from django.urls import path

from . import views
from .hours import hours

urlpatterns = [
    path("hours/", hours, name="hours"),
    path("my-list/", views.my_list, name="my_list"),
    path("programs/<int:pk>/step/", views.move, name="move"),
]
