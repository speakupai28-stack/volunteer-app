from django.contrib import admin

from .models import ListedPlace


@admin.register(ListedPlace)
class ListedPlaceAdmin(admin.ModelAdmin):
    list_display = ["program", "user", "step", "changed_on"]
    list_filter = ["step"]
    search_fields = ["program__name", "user__email"]
    autocomplete_fields = ["program", "user"]
