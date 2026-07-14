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

            # Optional document IDs
            original_doc_id = data.get('original_document_id')
            correct_doc_id = data.get('correct_document_id')

            if extracted_text and correct_text:
                # Direct text comparison
                # Create new analysis
                analysis = models.TextAnalysis.objects.create(
                    original_text=extracted_text,
                    correct_text=correct_text
                )

                # Link to documents if provided
                if original_doc_id:
                    try:
                        original_doc = models.Document.objects.get(id=original_doc_id)
                        analysis.original_document = original_doc
                    except models.Document.DoesNotExist:
                        pass

                if correct_doc_id:
                    try:
                        correct_doc = models.Document.objects.get(id=correct_doc_id)
                        analysis.correct_document = correct_doc
                    except models.Document.DoesNotExist:
                        pass

                analysis.save()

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

        response_data = {
            'id': analysis.id,
            'original_text': analysis.original_text,
            'correct_text': analysis.correct_text,
            'analyzed_text': analysis.analyzed_text,
            'errors_found': analysis.errors_found,
            'enhancements': analysis.enhancements,
            'comparison_explanation': analysis.comparison_explanation,
            'preferred_text': analysis.preferred_text,
            'created_at': analysis.created_at.isoformat(),
            'updated_at': analysis.updated_at.isoformat(),
        }

        # Include document information if available
        if analysis.original_document:
            response_data['original_document'] = {
                'id': analysis.original_document.id,
                'file_name': analysis.original_document.image.name,
            }

        if analysis.correct_document:
            response_data['correct_document'] = {
                'id': analysis.correct_document.id,
                'file_name': analysis.correct_document.image.name,
            }

        return http.JsonResponse(response_data)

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

            # Create TextEnhancement instance
            enhancement = models.TextEnhancement.objects.create(original_text=text)

            # Start the enhancement task
            task = tasks.enhance_text_with_openai.delay(enhancement.id)

            return http.JsonResponse({
                'task_id': task.id,
                'enhancement_id': enhancement.id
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
            enhancement_id = task_result.result
            enhancement = models.TextEnhancement.objects.get(id=enhancement_id)
            return http.JsonResponse({
                'status': 'SUCCESS',
                'enhancement': {
                    'id': enhancement.id,
                    'original_text': enhancement.original_text,
                    'enhanced_text': enhancement.enhanced_text,
                    'errors_found': enhancement.errors_found,
                    'enhancements': enhancement.enhancements,
                    'created_at': enhancement.created_at.isoformat(),
                    'updated_at': enhancement.updated_at.isoformat()
                }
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


def enhancement_list(request):
    """
    Get a list of all text enhancements
    """
    try:
        enhancements = models.TextEnhancement.objects.all().order_by('-created_at')

        enhancements_data = []
        for enhancement in enhancements:
            enhancements_data.append({
                'id': enhancement.id,
                'original_text_preview': enhancement.original_text[:100] + '...' if len(enhancement.original_text) > 100 else enhancement.original_text,
                'enhanced_text_preview': enhancement.enhanced_text[:100] + '...' if enhancement.enhanced_text and len(enhancement.enhanced_text) > 100 else (enhancement.enhanced_text or ''),
                'created_at': enhancement.created_at.isoformat(),
                'has_results': bool(enhancement.enhanced_text)
            })

        return http.JsonResponse({
            'enhancements': enhancements_data
        })

    except Exception as e:
        return http.JsonResponse({'error': str(e)}, status=500)


def enhancement_detail(request, enhancement_id):
    """
    Get the details of a text enhancement
    """
    try:
        enhancement = shortcuts.get_object_or_404(models.TextEnhancement, id=enhancement_id)

        return http.JsonResponse({
            'id': enhancement.id,
            'original_text': enhancement.original_text,
            'enhanced_text': enhancement.enhanced_text,
            'errors_found': enhancement.errors_found,
            'enhancements': enhancement.enhancements,
            'created_at': enhancement.created_at.isoformat(),
            'updated_at': enhancement.updated_at.isoformat()
        })

    except Exception as e:
        return http.JsonResponse({'error': str(e)}, status=500)


@require_POST
@csrf_exempt
def enhancement_delete(request, enhancement_id):
    """
    Delete a text enhancement
    """
    try:
        enhancement = shortcuts.get_object_or_404(models.TextEnhancement, id=enhancement_id)
        enhancement.delete()
        return http.JsonResponse({'success': True})

    except Exception as e:
        return http.JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
def evaluate_texts(request):
    """
    Create a new document evaluation - evaluate and compare two texts
    """
    if request.method == 'POST':
        try:
            data = json.loads(request.body)

            text_a = data.get('text_a', '').strip()
            text_b = data.get('text_b', '').strip()
            total_marks = data.get('total_marks', 10.0)

            # Validate total_marks
            try:
                total_marks = float(total_marks)
                if total_marks <= 0:
                    return http.JsonResponse({'error': 'Total marks must be greater than 0'}, status=400)
            except (ValueError, TypeError):
                return http.JsonResponse({'error': 'Invalid total marks value'}, status=400)

            if text_a and text_b:
                # Create new evaluation
                evaluation = models.DocumentEvaluation.objects.create(
                    text_a=text_a,
                    text_b=text_b,
                    total_marks=total_marks
                )

                # Start the evaluation task
                try:
                    task = tasks.evaluate_texts_with_openai.delay(evaluation.id)
                except Exception as e:
                    # Return full exception message to help debug 500s
                    return http.JsonResponse(
                        {
                            'error': 'Failed to enqueue evaluation task',
                            'details': str(e),
                            'evaluation_id': evaluation.id,
                        },
                        status=500,
                    )

                return http.JsonResponse({
                    'task_id': task.id,
                    'evaluation_id': evaluation.id
                })


            else:
                return http.JsonResponse({'error': 'Both text_a and text_b are required'}, status=400)

        except json.JSONDecodeError:
            return http.JsonResponse({'error': 'Invalid JSON'}, status=400)
        except Exception as e:
            return http.JsonResponse({'error': str(e)}, status=500)

    return http.JsonResponse({'error': 'Method not allowed'}, status=405)


def evaluation_detail(request, evaluation_id):
    """
    Get the details of a document evaluation
    """
    try:
        evaluation = models.DocumentEvaluation.objects.get(id=evaluation_id)

        return http.JsonResponse({
            'id': evaluation.id,
            'text_a': evaluation.text_a,
            'text_b': evaluation.text_b,
            'differences_found': evaluation.differences_found,
            'evaluation_summary': evaluation.evaluation_summary,
            'preferred_text': evaluation.preferred_text,
            'marks_obtained': evaluation.marks_obtained,
            'total_marks': evaluation.total_marks,
            'created_at': evaluation.created_at.isoformat(),
            'updated_at': evaluation.updated_at.isoformat()
        })

    except models.DocumentEvaluation.DoesNotExist:
        return http.JsonResponse({'error': 'Evaluation not found'}, status=404)
    except Exception as e:
        return http.JsonResponse({'error': str(e)}, status=500)


def evaluation_task_status(request, task_id):
    """
    Get the status of document evaluation task
    """
    try:
        task_result = celery_result.AsyncResult(task_id)

        if task_result.state == 'SUCCESS':
            evaluation_id = task_result.result
            evaluation = models.DocumentEvaluation.objects.get(id=evaluation_id)
            return http.JsonResponse({
                'status': 'SUCCESS',
                'evaluation_id': evaluation_id,
                'evaluation': {
                    'id': evaluation.id,
                    'text_a': evaluation.text_a,
                    'text_b': evaluation.text_b,
                    'differences_found': evaluation.differences_found,
                    'evaluation_summary': evaluation.evaluation_summary,
                    'preferred_text': evaluation.preferred_text,
                    'marks_obtained': evaluation.marks_obtained,
                    'total_marks': evaluation.total_marks,
                    'created_at': evaluation.created_at.isoformat(),
                    'updated_at': evaluation.updated_at.isoformat()
                }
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


def evaluation_list(request):
    """
    Get a list of all document evaluations
    """
    try:
        evaluations = models.DocumentEvaluation.objects.all().order_by('-created_at')

        evaluations_data = []
        for evaluation in evaluations:
            evaluations_data.append({
                'id': evaluation.id,
                'text_a_preview': evaluation.text_a[:100] + '...' if len(evaluation.text_a) > 100 else evaluation.text_a,
                'text_b_preview': evaluation.text_b[:100] + '...' if len(evaluation.text_b) > 100 else evaluation.text_b,
                'preferred_text': evaluation.preferred_text,
                'marks_obtained': evaluation.marks_obtained,
                'total_marks': evaluation.total_marks,
                'created_at': evaluation.created_at.isoformat(),
                'has_results': bool(evaluation.evaluation_summary)
            })

        return http.JsonResponse({
            'evaluations': evaluations_data
        })

    except Exception as e:
        return http.JsonResponse({'error': str(e)}, status=500)


@require_POST
@csrf_exempt
def evaluation_delete(request, evaluation_id):
    """
    Delete a document evaluation
    """
    try:
        evaluation = shortcuts.get_object_or_404(models.DocumentEvaluation, id=evaluation_id)
        evaluation.delete()
        return http.JsonResponse({'success': True})

    except Exception as e:
        return http.JsonResponse({'error': str(e)}, status=500)


