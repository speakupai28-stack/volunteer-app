# Volunteer App

Helps students find volunteer programs that accept their age. **New here? Start with the [business overview](BUSINESS_OVERVIEW.md):** what we're building, who it's for and how it makes money.

## Current status of the website
*Updated 26 December 2026.*

| Part | Status |
|---|---|
| Town, finding places, accounts, My list and My hours | Early version works on our own computers, with made-up programs |
| **Magic house entrance** | Connected as the front page in this copy (the `magic-house` branch), not in the main website yet |
| Online for everyone | Not yet. See [Before this goes online](#before-this-goes-online) |

### New draft: the magic house
A possible new front page. Students press the doors of a big house and walk into a library. Each of the 20 books on the shelf is an interest. Press one and it flies to the lectern and opens, and a little house that fits the interest floats out.

| Outside | In the library |
|---|---|
| ![A big stone house at night with closed wooden doors](drafts/magic-house-outside.jpg) | ![A library shelf of books, with an open book on a lectern and a house shaped like a camera floating above it](drafts/magic-house-library.jpg) |

**Try it:** download [drafts/magic-house.html](drafts/magic-house.html) and open it in a browser while you're online. If you already have the project:

    open ~/volunteer-app/drafts/magic-house.html

**In this copy:** the magic house is the front page (`/`). Picked books, age and city lead to the normal places page (`/places/`), which also has the simple version with the town. The code is in `house.html`, `house.css`, `house.js` (what things do) and `house-look.js` (how things look: surfaces, light and colour).

**All the code on one page:** see [Rough landing page](rough-drafts/Rough%20landing%20page.md), the first of the [rough drafts](rough-drafts/README.md). Each section of the website will get one.

**Still to do:** improve it for phones held sideways, test it on a real phone and with students, and keep our own copy of the 3D library (three.js) instead of loading it from unpkg.com.

## Start the website
    cd ~/volunteer-app
    .venv/bin/python manage.py runserver

Then open http://127.0.0.1:8000. Press Control + C to stop it.

## Add and check programs
Make your own admin login once (it asks for an email and password), then go to http://127.0.0.1:8000/admin.

    .venv/bin/python manage.py createsuperuser

## Other commands
- Run the tests: `.venv/bin/python manage.py test`
- Add the sample programs: `.venv/bin/python manage.py add_samples`
- Remove them: `.venv/bin/python manage.py add_samples --remove`
- Copy the latest code into the Obsidian vault: `.venv/bin/python update_vault.py`

## Save points (Git)
Git keeps a history of the code on this computer. It does not save the accounts or the secret key.

- See what changed since the last save point: `git status`
- Make a save point: `git add -A`, then `git commit -m "What changed"`
- See all save points: `git log --oneline`

## Where things are
- `programs/models.py`: what we store about a program
- `programs/views.py`: which programs a student gets to see
- `programs/templates/`: the pages (HTML)
- `programs/static/programs/style.css`: how they look (CSS)
- `programs/admin.py`: the private page for checking programs
- `accounts/`: sign-up, login and My account
- `mylist/`: My list and My hours. Sign in, mark a program as joined, and choose Log a shift to record pending hours.

## Forgot password
Emails aren't really sent yet. The reset link is printed in the terminal where the website is running.

## Before this goes online
This is set up for one computer only. It still needs:
- a newer Python and Django, DEBUG turned off, HTTPS, and a real database
- a real email service, so forgot-password links arrive
- a limit on wrong password tries
- the `?v=` in `base.html` changed, so browsers can remember the styles between visits
- a privacy policy linked from sign-up, and a named privacy officer
