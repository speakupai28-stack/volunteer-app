"""Fills the site with made-up programs: python manage.py add_samples
Take them away again with:             python manage.py add_samples --remove"""
from django.core.management.base import BaseCommand
from django.db import transaction

from programs.models import Interest, Program

INTERESTS = {
    "animals": "Animals", "arts": "Arts and culture", "environment": "Environment",
    "need": "Helping people in need", "health": "Health", "kids": "Helping kids",
    "seniors": "Seniors", "sports": "Sports", "tech": "Technology",
    "cooking": "Cooking", "gaming": "Gaming", "history": "History", "languages": "Languages",
    "making": "Building things", "music": "Music", "outdoors": "Outdoors", "photo": "Photo and film",
    "reading": "Reading and writing", "science": "Science",
}
V, R = Program.City.VANCOUVER, Program.City.RICHMOND

# name, organization, summary, description, city, area, time, age, interests, consent, record check, training
SAMPLES = [
    ("Shoreline cleanup crew", "Sample Shore Group", "Pick up litter along the water and count what you find.", "You'll work in a small team with gloves and bags. At the end, you'll sort and count the litter so the group can share the results.", V, "Kitsilano", "3 hours, one Saturday a month", 13, ["environment", "outdoors"], True, False, False),
    ("Community garden helper", "Sample Garden Society", "Plant, water and harvest vegetables that go to local families.", "You'll look after garden beds with an adult leader. No gardening experience needed, but you will get muddy.", R, "Steveston", "2 hours a week, spring to fall", 13, ["environment", "outdoors", "need"], True, False, False),
    ("Library reading buddy", "Sample Reading Club", "Read with younger kids and help them enjoy books.", "You'll be paired with a child in Grades 1 to 3. You'll read together, play word games and cheer them on.", R, "City Centre", "1 hour, Wednesdays after school", 14, ["kids", "reading"], True, False, True),
    ("Food hub sorter", "Sample Food Hub", "Sort donated food and pack boxes for families.", "You'll check dates, sort food and pack boxes with a team. You'll be standing for most of the shift.", V, "Strathcona", "3 hours, evenings or weekends", 15, ["need"], True, False, True),
    ("Festival set-up team", "Sample Arts Festival", "Help build, decorate and run a neighbourhood arts festival.", "You'll put up signs, help artists carry things in and answer visitors' questions.", V, "Mount Pleasant", "One weekend in June", 14, ["arts", "music"], True, False, False),
    ("Tech help for seniors", "Sample Seniors Centre", "Show seniors how to use their phones and video call family.", "You'll sit with one person at a time and help with whatever they bring. Patience matters more than being a tech expert.", R, "Brighouse", "2 hours, Sundays", 15, ["seniors", "tech"], True, False, True),
    ("Youth soccer helper", "Sample Kids Soccer", "Set up drills and help coach players aged 5 to 8.", "You'll help the coach set up, join in with drills and keep the games friendly.", V, "Hastings-Sunrise", "2 hours, Saturday mornings", 14, ["sports", "kids"], True, False, False),
    ("Shelter care assistant", "Sample Animal Shelter", "Clean, feed and spend time with cats and rabbits.", "You'll clean cages, fill food bowls and help shy animals get used to people.", V, "East Vancouver", "3 hours a week for 4 months", 16, ["animals"], False, False, True),
    ("Hospital welcome desk", "Sample Hospital Volunteers", "Greet visitors and help them find their way.", "You'll give directions, walk with visitors who need help and keep the desk tidy.", R, "City Centre", "3 hours a week for 6 months", 16, ["health", "seniors"], False, True, True),
    ("Weekend meal driver", "Sample Meal Delivery", "Deliver warm meals to people who can't leave home.", "You'll pick up meals, drive a set route and check in with each person.", V, "Fairview", "2 hours, weekends", 19, ["need", "seniors"], False, True, True),
    ("Community kitchen helper", "Sample Kitchen Society", "Cook and serve a hot lunch with a friendly team.", "You'll chop vegetables, follow simple recipes and serve lunch. An adult cook handles the stove and ovens.", V, "Grandview", "3 hours, Saturdays", 14, ["cooking", "need"], True, False, True),
    ("Board game night host", "Sample Games Club", "Teach board games and video games at a weekly game night.", "You'll set up tables, explain the rules of games like chess, and make sure nobody sits alone.", R, "City Centre", "2 hours, Fridays", 14, ["gaming", "kids"], True, False, False),
    ("Heritage house guide", "Sample Heritage House", "Show visitors around an old house and tell its stories.", "You'll learn the history of the house, lead short tours and help with school visits.", R, "Steveston", "3 hours, weekends", 15, ["history"], True, False, True),
    ("Conversation buddy", "Sample Newcomers Group", "Practise English with people who are new to Canada.", "You'll chat in small groups, play word games and answer questions about living here. Speaking another language helps, but you don't need to.", V, "Renfrew", "2 hours, Tuesdays after school", 15, ["languages", "reading"], True, False, True),
    ("Bike repair crew", "Sample Bike Workshop", "Fix up donated bikes for people who need one.", "You'll learn to change tires, tune brakes and clean parts. All the tools are provided.", V, "Strathcona", "3 hours, Sundays", 14, ["making", "need"], True, False, True),
    ("Youth concert crew", "Sample Music Society", "Set up the stage and sound for free youth concerts.", "You'll carry gear, help with sound checks and welcome the audience. You don't have to play an instrument.", V, "Mount Pleasant", "4 hours, once a month", 14, ["music", "tech"], True, False, False),
    ("Event photo team", "Sample Community Centre", "Take photos and short videos at community events.", "You'll work in pairs, ask people before taking their picture, and help choose the best ones to share.", R, "Thompson", "3 hours, when events are on", 14, ["photo", "arts"], True, False, False),
    ("Science club helper", "Sample Science Club", "Help kids do hands-on experiments after school.", "You'll set out supplies, help small groups with each experiment and clean up at the end.", V, "Kerrisdale", "2 hours, Thursdays after school", 14, ["science", "kids"], True, False, True),
    ("Nature photo walk", "Sample Park Friends", "Take photos of birds, plants and trails for a park group.", "You'll walk the trails with a leader, take photos of what you find and help pick the best ones for the group's website. A phone camera is fine.", V, "Stanley Park", "2 hours, two Sundays a month", 13, ["outdoors", "photo"], True, False, False),
    ("Trail care crew", "Sample Trail Society", "Fix up forest trails and clear plants that don't belong.", "You'll rake paths, pull invasive plants and carry supplies with a crew leader. Wear boots, because you'll be outside rain or shine.", V, "Dunbar", "3 hours, Saturday mornings", 13, ["outdoors", "environment"], True, False, False),
    ("Youth film crew", "Sample Film Club", "Film and edit short videos for local charities.", "You'll plan shots, record interviews and learn to edit. Cameras and computers are provided.", V, "Mount Pleasant", "2 hours, Wednesdays after school", 14, ["photo", "tech"], True, False, True),
    ("Warm clothes drive", "Sample Neighbour House", "Sort warm clothes and pack bags for people who need them.", "You'll check coats and blankets, sort them by size and pack bags with a team. Staff hand them out.", V, "Mount Pleasant", "2 hours, Saturdays", 13, ["need"], True, False, False),
]

# Samples that need their own drawing. The rest use the one for their first interest.
PICTURES = {
    "Shoreline cleanup crew": "shore", "Community garden helper": "garden", "Library reading buddy": "library",
    "Youth soccer helper": "sports", "Tech help for seniors": "tech", "Weekend meal driver": "van",
    "Board game night host": "gaming",
    "Conversation buddy": "languages", "Event photo team": "photo",
    "Nature photo walk": "photo", "Food hub sorter": "food", "Trail care crew": "outdoors",
}


class Command(BaseCommand):
    help = "Adds made-up sample programs, or removes them with --remove."

    def add_arguments(self, parser):
        parser.add_argument("--remove", action="store_true")

    @transaction.atomic
    def handle(self, *args, **options):
        if options["remove"]:
            samples = Program.objects.filter(is_sample=True)
            count = samples.count()
            samples.delete()
            self.stdout.write(f"Removed {count} sample programs.")
            return
        interests = {s: Interest.objects.get_or_create(slug=s, defaults={"name": n})[0] for s, n in INTERESTS.items()}
        for name, org, summary, text, city, area, time, age, likes, consent, check, training in SAMPLES:
            program, _ = Program.objects.update_or_create(
                name=name, is_sample=True,
                defaults=dict(
                    organization=org, summary=summary, description=text, city=city, area=area,
                    time_commitment=time, min_age=age, needs_parent_consent=consent,
                    needs_record_check=check, needs_training=training, status=Program.Status.LISTED,
                    picture=PICTURES.get(name, ""),
                ),
            )
            program.interests.set([interests[s] for s in likes])
        self.stdout.write(f"Added {len(SAMPLES)} sample programs.")
