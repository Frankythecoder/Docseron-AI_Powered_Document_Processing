"""
WSGI config for ai_exams project.

It exposes the WSGI callable as a module-level variable named ``application``.

For more information on this file, see
https://docs.djangoproject.com/en/5.0/howto/deployment/wsgi/
"""

import os

from django.core.wsgi import get_wsgi_application
#django regisrtry
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'ai_exams.settings')

application = get_wsgi_application()