import django.shortcuts as shortcuts
from django import http
from celery import result as celery_result
from scanner import models
from scanner import forms
from scanner import tasks
from django.views.decorators.http import require_POST

def upload_document(request):
    if request.method == 'POST':
        form = forms.DocumentForm(request.POST, request.FILES)
        if form.is_valid():
            document = form.save()
            task = tasks.process_document.delay(document.id)  # Enqueue the Celery task
            
            return http.JsonResponse({'task_id': task.id, 'document_id': document.id})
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
    return shortcuts.render(request, 'scanner/document_list.html', {'documents': documents})

def document_detail(request, pk):
    document = shortcuts.get_object_or_404(models.Document, pk=pk)
    return shortcuts.render(request, 'scanner/document_detail.html', {
        'document': document,
    })


@require_POST
def document_delete(request, pk):
    document = shortcuts.get_object_or_404(models.Document, pk=pk)
    document.delete()
    return shortcuts.redirect('document_list')


