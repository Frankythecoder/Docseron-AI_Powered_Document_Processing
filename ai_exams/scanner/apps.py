from django import apps


class ScannerConfig(apps.AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'scanner'
