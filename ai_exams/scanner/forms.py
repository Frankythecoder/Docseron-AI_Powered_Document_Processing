from django import forms
from scanner import models

class DocumentForm(forms.ModelForm):
    class Meta:
        model = models.Document
        fields = ('image',)
        widgets = {
            'image': forms.ClearableFileInput(attrs={'accept': 'image/*,.pdf'}),
        }