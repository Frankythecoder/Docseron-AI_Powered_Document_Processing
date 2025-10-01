import django.shortcuts as shortcuts
from django import http
from celery import result as celery_result
from scanner import models
from scanner import forms
from scanner import tasks
from django.views.decorators.http import require_POST
from django.views.decorators.csrf import csrf_exempt
import json
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer
from io import BytesIO

@csrf_exempt
def upload_document(request):
    if request.method == 'POST':
        form = forms.DocumentForm(request.POST, request.FILES)
        if form.is_valid():
            document = form.save()
            task = tasks.process_document.delay(document.id)  # Enqueue the Celery task

            return http.JsonResponse({'task_id': task.id, 'document_id': document.id})
        else:
            return http.JsonResponse({'error': 'Invalid form data'}, status=400)
    else:
        form = forms.DocumentForm()
    return shortcuts.render(request, 'scanner/upload_document.html', {'form': form})

def check_task_status(request, task_id):
    task_result = celery_result.AsyncResult(task_id)
    if task_result.state == 'SUCCESS':
        document_id = task_result.result
        return http.JsonResponse({'status': 'SUCCESS', 'document_id': document_id})
    else:
        return http.JsonResponse({'status': task_result.state})

def document_list(request):
    documents = models.Document.objects.all()
    if request.headers.get('Accept') == 'application/json':
        return http.JsonResponse({
            'documents': [
                {
                    'id': doc.id,
                    'image_url': doc.image.url if doc.image else '',
                    'file_name': doc.image.name if doc.image else '',
                    'extracted_text': doc.extracted_text or '',
                }
                for doc in documents
            ]
        })
    return shortcuts.render(request, 'scanner/document_list.html', {'documents': documents})

def document_detail(request, pk):
    document = shortcuts.get_object_or_404(models.Document, pk=pk)
    if request.headers.get('Accept') == 'application/json':
        return http.JsonResponse({
            'id': document.id,
            'image_url': document.image.url if document.image else '',
            'file_name': document.image.name if document.image else '',
            'extracted_text': document.extracted_text or '',
        })
    return shortcuts.render(request, 'scanner/document_detail.html', {
        'document': document,
    })

def download_pdf(request, pk):
    document = shortcuts.get_object_or_404(models.Document, pk=pk)
    extracted_text = document.extracted_text or 'No extracted text available'

    # Create a PDF buffer
    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter)
    styles = getSampleStyleSheet()

    # Build the PDF content
    story = []
    title = Paragraph("Extracted Text", styles['Title'])
    story.append(title)
    story.append(Spacer(1, 12))

    # Split text into paragraphs and add them
    paragraphs = extracted_text.split('\n\n')
    for para in paragraphs:
        if para.strip():
            p = Paragraph(para.replace('\n', '<br/>'), styles['Normal'])
            story.append(p)
            story.append(Spacer(1, 6))

    doc.build(story)

    # Get the PDF data
    pdf_data = buffer.getvalue()
    buffer.close()

    # Create the response
    response = http.HttpResponse(pdf_data, content_type='application/pdf')
    response['Content-Disposition'] = f'attachment; filename="extracted_text_{pk}.pdf"'
    return response


@require_POST
@csrf_exempt
def document_delete(request, pk):
    document = shortcuts.get_object_or_404(models.Document, pk=pk)
    document.delete()
    return shortcuts.redirect('document_list')


@csrf_exempt
def analyze_text(request):
    """
    Create a new text analysis - compare extracted text with correct reference text
    """
    if request.method == 'POST':
        try:
            data = json.loads(request.body)

            # Check for direct text comparison
            extracted_text = data.get('extracted_text', '').strip()
            correct_text = data.get('correct_text', '').strip()

            if extracted_text and correct_text:
                # Direct text comparison
                # Create new analysis
                analysis = models.TextAnalysis.objects.create(
                    original_text=extracted_text,
                    correct_text=correct_text
                )
            else:
                return http.JsonResponse({'error': 'Both extracted_text and correct_text are required'}, status=400)

            # Start the analysis task
            task = tasks.analyze_text_with_openai.delay(analysis.id)

            return http.JsonResponse({
                'analysis_id': analysis.id,
                'task_id': task.id
            })

        except json.JSONDecodeError:
            return http.JsonResponse({'error': 'Invalid JSON'}, status=400)
        except Exception as e:
            return http.JsonResponse({'error': str(e)}, status=500)

    return http.JsonResponse({'error': 'Method not allowed'}, status=405)


def analysis_detail(request, analysis_id):
    """
    Get analysis details
    """
    try:
        analysis = shortcuts.get_object_or_404(models.TextAnalysis, id=analysis_id)
        
        return http.JsonResponse({
            'id': analysis.id,
            'original_text': analysis.original_text,
            'correct_text': analysis.correct_text,
            'analyzed_text': analysis.analyzed_text,
            'errors_found': analysis.errors_found,
            'enhancements': analysis.enhancements,
            'created_at': analysis.created_at.isoformat(),
            'updated_at': analysis.updated_at.isoformat(),
        })
        
    except Exception as e:
        return http.JsonResponse({'error': str(e)}, status=500)


def analysis_list(request):
    """
    Get list of all text analyses
    """
    try:
        analyses = models.TextAnalysis.objects.all().order_by('-created_at')

        return http.JsonResponse({
            'analyses': [
                {
                    'id': analysis.id,
                    'original_text': (analysis.original_text or '')[:100] + ('...' if len(analysis.original_text or '') > 100 else ''),
                    'created_at': analysis.created_at.isoformat(),
                    'has_results': bool(analysis.analyzed_text),
                }
                for analysis in analyses
            ]
        })

    except Exception as e:
        return http.JsonResponse({'error': str(e)}, status=500)


@require_POST
@csrf_exempt
def analysis_delete(request, analysis_id):
    """
    Delete a text analysis
    """
    try:
        analysis = shortcuts.get_object_or_404(models.TextAnalysis, id=analysis_id)
        analysis.delete()
        return http.JsonResponse({'success': True})

    except Exception as e:
        return http.JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
def enhance_text(request):
    """
    Enhance text using OpenAI to make it more professional
    """
    if request.method == 'POST':
        try:
            data = json.loads(request.body)
            text = data.get('text', '').strip()

            if not text:
                return http.JsonResponse({'error': 'Text is required'}, status=400)

            # Start the enhancement task
            task = tasks.enhance_text_with_openai.delay(text)

            return http.JsonResponse({
                'task_id': task.id
            })

        except json.JSONDecodeError:
            return http.JsonResponse({'error': 'Invalid JSON'}, status=400)
        except Exception as e:
            return http.JsonResponse({'error': str(e)}, status=500)

    return http.JsonResponse({'error': 'Method not allowed'}, status=405)


def enhance_task_status(request, task_id):
    """
    Get the status and result of text enhancement task
    """
    try:
        task_result = celery_result.AsyncResult(task_id)

        if task_result.state == 'SUCCESS':
            result = task_result.result
            return http.JsonResponse({
                'status': 'SUCCESS',
                'enhanced_text': result.get('enhanced_text', ''),
                'errors_found': result.get('errors_found', []),
                'enhancements': result.get('enhancements', [])
            })
        elif task_result.state == 'FAILURE':
            return http.JsonResponse({
                'status': 'FAILURE',
                'error': str(task_result.info)
            })
        else:
            return http.JsonResponse({'status': task_result.state})

    except Exception as e:
        return http.JsonResponse({'error': str(e)}, status=500)


