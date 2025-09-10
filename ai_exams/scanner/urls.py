# urls.py
from django import urls
from scanner import views

urlpatterns = [
    urls.path('upload/', views.upload_document, name='upload_document'),
    urls.path('documents/', views.document_list, name='document_list'),
    urls.path('documents/<int:pk>/', views.document_detail, name='document_detail'),
    urls.path('documents/<int:pk>/delete/', views.document_delete, name='document_delete'),
    urls.path('task_status/<str:task_id>/', views.check_task_status, name='check_task_status'),
]
