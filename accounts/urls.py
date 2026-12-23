from django.contrib.auth import views as auth
from django.urls import path

from . import views
from .forms import LoginForm

PAGE = "accounts/form_page.html"


def words(heading, text="", button="", **more):
    return {"heading": heading, "text": text, "button": button, **more}


urlpatterns = [
    path("sign-up/", views.sign_up, name="sign_up"),
    path("log-in/", auth.LoginView.as_view(
        template_name=PAGE, authentication_form=LoginForm, redirect_authenticated_user=True,
        extra_context=words("Welcome back", button="Log in", is_login=True)), name="login"),
    path("log-out/", auth.LogoutView.as_view(http_method_names=["post", "options"]), name="logout"),
    path("account/", views.account, name="account"),
    path("account/delete/", views.delete_account, name="delete_account"),
    path("account/password/", auth.PasswordChangeView.as_view(
        template_name=PAGE, extra_context=words("Change your password", button="Save new password")), name="password_change"),
    path("account/password/done/", auth.PasswordChangeDoneView.as_view(
        template_name=PAGE, extra_context=words("Your password is changed")), name="password_change_done"),
    # Forgot password
    path("forgot/", auth.PasswordResetView.as_view(
        template_name=PAGE, email_template_name="accounts/reset_email.txt", subject_template_name="accounts/reset_subject.txt",
        extra_context=words("Forgot your password?", "Type your email and we'll send you a link to make a new one.", "Send the link")),
        name="password_reset"),
    path("forgot/sent/", auth.PasswordResetDoneView.as_view(
        template_name=PAGE, extra_context=words("Check your email", "If there's an account with that email, a link is on its way.")),
        name="password_reset_done"),
    path("forgot/<uidb64>/<token>/", auth.PasswordResetConfirmView.as_view(
        template_name=PAGE, extra_context=words("Make a new password", button="Save new password")), name="password_reset_confirm"),
    path("forgot/done/", auth.PasswordResetCompleteView.as_view(
        template_name=PAGE, extra_context=words("Your new password is ready", offer_login=True)), name="password_reset_complete"),
]
