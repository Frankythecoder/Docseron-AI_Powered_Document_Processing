import django.shortcuts as shortcuts
from django import http
from celery import result as celery_result
from scanner import models
from scanner import forms
from scanner import tasks
from django.views.decorators.http import require_POST
from django.views.decorators.csrf import csrf_exempt
import json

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


@require_POST
@csrf_exempt
def document_delete(request, pk):
    document = shortcuts.get_object_or_404(models.Document, pk=pk)
    document.delete()
    return shortcuts.redirect('document_list')


