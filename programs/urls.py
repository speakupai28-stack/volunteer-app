from django.urls import path

from . import views

urlpatterns = [
    path("", views.magic_house, name="magic_house"),
    path("places/", views.program_list, name="program_list"),
    path("programs/<int:pk>/", views.program_detail, name="program_detail"),
]
