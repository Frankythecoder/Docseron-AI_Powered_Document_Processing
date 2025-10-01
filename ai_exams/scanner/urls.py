# urls.py
from django import urls
from scanner import views

urlpatterns = [
    urls.path('upload/', views.upload_document, name='upload_document'),
    urls.path('documents/', views.document_list, name='document_list'),
    urls.path('documents/<int:pk>/', views.document_detail, name='document_detail'),
    urls.path('documents/<int:pk>/download/', views.download_pdf, name='download_pdf'),
    urls.path('documents/<int:pk>/delete/', views.document_delete, name='document_delete'),
    urls.path('task_status/<str:task_id>/', views.check_task_status, name='check_task_status'),

    # Text analysis endpoints
    urls.path('analyze-text/', views.analyze_text, name='analyze_text'),
    urls.path('analyses/', views.analysis_list, name='analysis_list'),
    urls.path('analyses/<int:analysis_id>/', views.analysis_detail, name='analysis_detail'),
    urls.path('analyses/<int:analysis_id>/delete/', views.analysis_delete, name='analysis_delete'),

    # Document Enhancer endpoints
    urls.path('enhance-text/', views.enhance_text, name='enhance_text'),
    urls.path('enhance_task_status/<str:task_id>/', views.enhance_task_status, name='enhance_task_status'),
]
