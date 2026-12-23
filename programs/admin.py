"""The private page where we add, check and hide programs."""
from django.contrib import admin
from django.utils import timezone

from .models import Interest, Program


@admin.register(Interest)
class InterestAdmin(admin.ModelAdmin):
    prepopulated_fields = {"slug": ["name"]}


@admin.register(Program)
class ProgramAdmin(admin.ModelAdmin):
    list_display = ["name", "organization", "city", "min_age", "status", "last_checked", "is_sample"]
    list_filter = ["status", "city", "is_sample", "interests"]
    search_fields = ["name", "organization"]
    filter_horizontal = ["interests"]
    actions = ["mark_checked", "hide"]

    @admin.action(description="I checked these today: put them on the site")
    def mark_checked(self, request, queryset):
        count = queryset.update(status=Program.Status.LISTED, last_checked=timezone.localdate())
        self.message_user(request, f"{count} program(s) are on the site.")

    @admin.action(description="Hide these from students")
    def hide(self, request, queryset):
        count = queryset.update(status=Program.Status.HIDDEN)
        self.message_user(request, f"{count} program(s) hidden.")
