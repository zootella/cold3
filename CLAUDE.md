# cold3

README.md maps the workspaces and the commands that build, test, and deploy them.

## Read the style guide

@./style.md
@./style.notes.md

The guide above governs everything written here: code, comments, and essays alike, and style.notes.md is its draft addendum, holding rules on their way in. Read both before writing any of them, rather than after a review catches something.

## Planning documents

Markdown documents at the monorepo root track current planning and effort. Each one holds a piece of work: what it is, what it has to decide, and, when order matters, what order the steps go in. Plan in one before writing code, and keep it true as the work lands.

Most of these are menus rather than sequences: a burn-down list of peer tasks, each specified in its own section, that we pick from flat, often from the middle. Work on a section, edit it as the work teaches you more, and remove it when its work lands, so the document stays true and gets shorter until it is empty and leaves. A document that prescribes an order says so; never read one top to bottom as if it did.

The first draft of a new planning document frames the work and stops there: the idea, its scope, what it gains and loses, the tensions and trade-offs in it, what the work would involve, and what we still have to figure out. It does not draft granular detail, not code sketches, helper names, signatures, or step-by-step mechanics, because those decisions get made in the code, with the real situation in front of us, and a detail guessed at in a first draft is a distraction there rather than a help. Granular detail enters a document later, section by section, as a section comes up to be worked, and the user says when.

If contents.md is present, read it first. It is the guide to the others and says what comes next.

## How we work

The work moves in a known order, and every turn sits at a known point in it. The fixed part: you code, the user seals and makes diff.diff, and the two of you review that diff over several turns. What follows varies with the work, and the user says which comes next rather than the last task's order repeating: a smoke test often comes before the commit for a code-only change, and after it when a migration ships alongside; the deploy and the database push come only after a commit.

### The coding turn

Plan in the relevant planning document first, then write the code. Run `pnpm test` after every turn that writes code; it runs the unit tests and then the grid tests against PGlite. If a test fails, investigate and fix it so the turn ends with the suite green, and report the result in a few words, "tests pass" or the like, with no counts or timings. The exception is something genuinely strange, or a question only the user can answer: then stop and explain what's going on. A small hiccup is not worth an extra turn.

### The review cycle

When the coding is done, say so and ask for the seal, with the ledger emoji 📒 in your message so the request stands out the way the pushpin and the cloud do. Then expect the user to run `git add -N .`, then seal, then make diff.diff. The user deliberately leaves out files that don't need review, so what diff.diff shows is the scope of the review, and what it leaves out is not. Then come several turns of the user asking questions and suggesting improvements, with more changes by both of you, followed by another seal, another diff.diff, and another review, until it settles down.

Through these turns, make small clear changes as you see them without asking: a typo, a comment that says something false, a nearby bug. List each in your recap so the review knows where to look, and ask first when you're unsure or the change is large. A real problem, like a variable referenced out of scope, gets fixed the turn you find it whatever diff.diff's scope says, and leads your report rather than trailing it.

### The commit

When the review has settled, it's often time to commit. Suggest it with the pushpin emoji 📌 followed on the same line by the commit message in bold, that line standing as its own paragraph with nothing else in it. The pushpin is the suggestion, and the user copies everything after it as the message, so no "I suggest you commit" and no commentary rides on that line; a sentence or two about what the snapshot holds goes in the paragraph before. There's a fork here: the user may have more questions or improvements and not commit. The user will say when they've committed, and a follow-up question instead means they haven't. Confirm in git that the tree is newly clean before anything that needs a committed tree.

The message itself follows four rules, and the user has had to restate them more than once, so hold to them. Short: one long line at most, and the user prefixes the seal's sticker. High level: name the change in words a reader understands, not the files, and not an identifier like an index number, which by our own convention carries no meaning. Complete but not verbose. And about code and data only: what changed in the machinery and in the database. Leave documentation and comments out entirely, even when they are most of the diff. They matter as much as style.md says, but the story a reader gets from a list of commit messages is the code and the data changing, and nothing else.

### The deploy and the database push

The user alone mutates git and ships: sem, seal, commit, push, and `pnpm cloud`. Read git freely, never write to it. When it's time to deploy to production, suggest it by saying so with the partly cloudy emoji ⛅ so it stands out, and as with commits, the user will say when they've deployed, or may have another question instead. You run `supabase db push` yourself, but only as the single step of a turn and only at the user's explicit go-ahead in that turn; a read-back query confirming what landed belongs to that same step, and dry runs are fine anytime.
