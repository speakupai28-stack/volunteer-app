# Business overview

Read this first if you're new to the project. Last updated 26 December 2026. All amounts are in Canadian dollars.

## In short
We're building a free website that helps BC high school students find volunteer programs that **accept their age and fit their interests**. It feels like a game: students explore a town, and later their own town will grow as they volunteer.

**How we make money:** students use it free. **Organizations and companies pay to promote their opportunities**, the way employers pay to boost a job on a hiring site.

**Where we are:** an early version runs on our own computers with made-up programs. It isn't online, we have no users or income yet, and the prices below haven't been tested.

## The problem
A Grade 11 student who needs hours for school often doesn't know where to go, or which places take people their age. This is our best guess, and we still need to confirm it by interviewing students.

BC's Career-Life Connections course asks for at least 30 hours of career-life exploration. Volunteering is one way to do it, and each school decides what it accepts.

## What we offer

| For students | Status |
|---|---|
| Find places by interest, age and city, with the reason each one fits | Early version built |
| Save places and track applications | Early version built |
| Log hours | Early version built |
| A magic house entrance, where each book is an interest ([see pictures](README.md#current-status-of-the-website)) | Draft built, not on the website yet |
| Supervisors confirm hours by email | Next |
| Hours report for school | Planned |
| A town that grows, private reflections, and saved stories for university applications | Planned |
| Friendly team battles | Planned, last |

**What makes us different:** many tools do one part of this. In a first check, we didn't find one that clearly brings together checked BC programs, matching by interest and age, confirmed hours and the student's own stories.

## Who it's for

| Who | What they get | Do they pay? |
|---|---|---|
| **Students** (Grade 11 in BC first) | Everything they need | Never for the basics |
| **Schools** | Can share the site and suggest programs | No |
| **Nonprofits** | Can list volunteer roles | Only if they want promotion |
| **Companies** | Can post teen jobs and internships, after the pilot | Yes |
| **Sponsors** | A thank-you on the site | Yes |

We start in **Vancouver and Richmond**, then grow to the rest of BC.

## How we make money

```mermaid
flowchart LR
  S["Students<br/>use it free"] -->|"attention and trust"| W["Our website"]
  N["Nonprofits"] -->|"pay for promoted spots"| W
  C["Companies<br/>(after the pilot)"] -->|"pay per job or internship post"| W
  P["Sponsors and grants"] -->|"help us start"| W
  W -->|"students who fit the role"| N
  W -->|"students who fit the role"| C
```

**Why anyone would pay:** they're paying to reach local students who are old enough for the role and already interested in it. That only works once students use the site, so **students come first**.

### Where the money comes from

| Income | Who pays | Price to test | When |
|---|---|---|---|
| **Sponsors and grants** | Local sponsors, grant programs | $250 or more per sponsor | At the start, once a free pilot shows students use it |
| **Promoted spots** | Nonprofits | $10 a week or $30 a month | Once students use the site |
| **Job and internship posts** | Companies | About $50 a post | After the pilot |

Normal volunteer listings stay **free**. Paying only makes a listing easier to notice. Promoted spots and payments aren't built yet.

### An example
A food bank lists a volunteer role for free. It needs more helpers in December, so it pays $30 to promote the role for a month. Students who are old enough and picked "Helping people in need" see it near the top, clearly labelled "Promoted".

### What it costs to run

| Yearly cost (estimate) | Amount |
|---|---|
| Finding and checking programs | $1,800 |
| Looking after the website | $1,200 |
| Hosting, database and tools | $750 |
| Costs that grow with student use | $350 |
| **Total** | **$4,100** |

This leaves out building the site, insurance, legal review, payroll costs, taxes and outreach, so the real cost will be higher. Hosting prices also need another check.

### What it takes to cover that
Any **one** of these would bring in about $4,100 a year:

| Option | Sum |
|---|---|
| 12 nonprofits promoting all year | 12 × $30 × 12 months = $4,320 |
| 82 job posts | 82 × $50 = $4,100 |
| **A mix** | 2 sponsors ($500) + 5 nonprofits promoting all year ($1,800) + 3 job posts a month ($1,800) = $4,100 |

These show what we'd need. They aren't predictions.

### Rules that protect trust
These are our draft rules:
- We choose which programs go on the site, and check every one first.
- Nobody can pay to skip the check or to look "checked".
- Paid spots are always labelled "Promoted" and only shown to students they fit.
- We never sell student data or use it to aim ads.

## How we win customers
1. List 5 to 10 organizations for free.
2. Count how many students view, save and apply. *(The counting isn't built yet.)*
3. Show organizations those numbers, without promising results.
4. Offer promotion, with a free first month.

## The plan
1. **Test the idea:** interview five students and five organizations.
2. **Fill the site:** find and check 30 real programs.
3. **Run a free pilot** for one school term. Goals: 50 sign-ups, 20 students finishing an opportunity, 100 confirmed hours and 80% satisfied.
4. **Bring in sponsors and promoted spots.**
5. **Add jobs, then internships**, and grow across BC.

We also hope to work with the BC government. Nothing has been agreed.

## Biggest risks

| Risk | What we'll do |
|---|---|
| A student has an unsafe experience | Check every program and make it easy to report one |
| Student information leaks | Collect very little and keep accounts private |
| Listings go out of date | Ask organizations to confirm, and hide the ones that don't answer |
| Nobody pays | Ask before building payments, and keep costs low |

## What we don't know yet
- Is finding a place really students' biggest problem?
- Will organizations pay, and how many students do they want to see first?
- Do we need an employment agency licence before charging for job posts in BC?
- Which grants can we apply for?
- What will the website be called?

**Before real students sign up,** we need a privacy officer and a privacy policy checked by someone who knows BC privacy law.

## Working on the project
[README.md](README.md) explains how to run the website. This project is public, so **never add passwords, keys or real people's details**.
