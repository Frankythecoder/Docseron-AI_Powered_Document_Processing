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
    urls.path('enhancements/', views.enhancement_list, name='enhancement_list'),
    urls.path('enhancements/<int:enhancement_id>/', views.enhancement_detail, name='enhancement_detail'),
    urls.path('enhancements/<int:enhancement_id>/delete/', views.enhancement_delete, name='enhancement_delete'),

    # Document Evaluation endpoints
    urls.path('evaluate-texts/', views.evaluate_texts, name='evaluate_texts'),
    urls.path('evaluations/', views.evaluation_list, name='evaluation_list'),
    urls.path('evaluations/<int:evaluation_id>/', views.evaluation_detail, name='evaluation_detail'),
    urls.path('evaluations/<int:evaluation_id>/delete/', views.evaluation_delete, name='evaluation_delete'),
    urls.path('evaluation_task_status/<str:task_id>/', views.evaluation_task_status, name='evaluation_task_status'),
]
