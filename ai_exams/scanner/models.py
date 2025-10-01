from django.db import models
from django.core.files.storage import default_storage

class Document(models.Model):
    image = models.FileField(upload_to='documents/')
    extracted_text = models.TextField(blank=True, null=True) 

    def __str__(self):
        return self.image.name

    def delete(self, using=None, keep_parents=False):
        # Remove associated file from storage before deleting the model
        image_path = self.image.name
        super().delete(using=using, keep_parents=keep_parents)
        if image_path and default_storage.exists(image_path):
            default_storage.delete(image_path)


class TextAnalysis(models.Model):
    original_text = models.TextField(blank=True, null=True)
    correct_text = models.TextField(blank=True, null=True)
    original_document = models.ForeignKey(Document, null=True, blank=True, on_delete=models.SET_NULL, related_name='original_analyses')
    correct_document = models.ForeignKey(Document, null=True, blank=True, on_delete=models.SET_NULL, related_name='correct_analyses')
    analyzed_text = models.TextField(blank=True, null=True)
    errors_found = models.JSONField(default=list, blank=True)
    enhancements = models.JSONField(default=list, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Analysis {self.id} - {self.created_at.strftime('%Y-%m-%d %H:%M')}"

    def save(self, *args, **kwargs):
        # If correct_document is set, populate correct_text from it
        if self.correct_document and not self.correct_text:
            self.correct_text = self.correct_document.extracted_text or ""
        super().save(*args, **kwargs)
