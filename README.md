# Web-Based Image Processing and Editing Platform

A MERN project (HTML, CSS, JavaScript, React, Node.js, Express, MongoDB).
Image editing (filters, crop, resize, GrabCut, etc.) runs **in the browser**.
The backend saves user accounts, projects, edit history, presets, accessibility settings and admin statistics.

| Folder | What is inside | Read this first |
|---|---|---|
| `backend/` | Node.js + Express + MongoDB API | `backend/README.md` |
| `frontend/` | React editor and admin pages | `frontend/README.md` |

**Read this whole file once before you write any code.** It is short, and it saves you from the most common Git problems.

---

## 1. The 7 golden rules

1. **Never work on `main`.** Always make your own branch.
2. **One task = one branch = one small pull request (PR).** Small PRs are reviewed fast. Big PRs are rejected.
3. **Claim your task first.** Open (or pick) a GitHub Issue and write "I am taking this". Two people must not edit the same file at the same time.
4. **Only touch the files your task needs.** Do not "clean up" other files, do not reformat the whole project.
5. **Never commit secrets.** No `.env`, no passwords, no tokens, no `uploads/` folder.
6. **No new npm packages** without the manager's written approval in the issue.
7. **If you used AI, you must understand every line** (see section 6). Marks and the viva depend on it.

Only the repo manager merges into `main`. Nobody else (not even for a "tiny fix") pushes to `main`.

---

## 2. One-time setup (Windows, PowerShell)

Install: Git, Node.js 20 or 22 (LTS), MongoDB Community (or a free MongoDB Atlas link), VS Code, Postman.

```powershell
git config --global user.name "Your Name"
git config --global user.email "your-github-email@example.com"
git config --global core.autocrlf input
git config --global pull.rebase false

git clone <REPO-URL>
cd <repo-folder>
cd backend
npm install
copy .env.example .env     # then open .env and fill the values (see backend/README.md)
npm test
```

If `npm test` passes, your setup is correct. Do not continue until it does.

---

## 3. The daily workflow (follow in this order)

### Step A: Start from the latest `main`

```powershell
git switch main
git pull origin main
```

### Step B: Make your branch

Branch name format: `type/short-description`. Types: `feature`, `fix`, `docs`, `test`.

```powershell
git switch -c feature/project-rename-api
```

Good names: `feature/preset-crud`, `fix/login-error-message`, `docs/api-update`.
Bad names: `my-branch`, `test`, `final2`.

### Step C: Make a small change, then test

```powershell
cd backend
npm test
```

### Step D: Check exactly what you are about to commit

```powershell
git status
git diff
```

Read the output. If you see a file you did not mean to change, or `.env`, or `node_modules`, **stop** and go to the edge cases (section 5).

### Step E: Commit

```powershell
git add backend/src/controllers/preset.controller.js backend/tests/api.integration.test.js
git commit -m "feat(presets): allow renaming a preset"
```

Add files by name. Avoid `git add .` until you are used to reading `git status`.

Commit message format: `type(area): what you did` in simple present tense.
Types: `feat`, `fix`, `docs`, `test`, `refactor`, `chore`.
Examples: `fix(auth): return 401 for wrong password`, `docs(api): add presets section`.

### Step F: Push your branch

```powershell
git push -u origin feature/project-rename-api
```

(The `-u` is needed only the first time for that branch.)

### Step G: Open the Pull Request

1. Open the repo on GitHub. Click **Compare & pull request**.
2. Base = `main`, compare = your branch.
3. Fill the PR template fully. "How did you test it?" is compulsory.
4. Wait for the green tick from the automatic tests (GitHub Actions).
5. The manager reviews. Check your notifications.

### Step H: After review

| Manager says | What you do |
|---|---|
| **Approved + merged** | Clean up (section 4). Pick the next task. |
| **Changes requested** | Fix on the **same branch**, commit, push. The PR updates by itself. Reply to each comment, then click "Re-request review". Do **not** open a new PR. |
| **Rejected / closed** | Read the reason. You may reuse the branch with a new approach, or start a fresh branch from `main`. Ask if unclear. |
| **"Please rebase/update"** | See edge case 3. |

---

## 4. After your PR is merged

```powershell
git switch main
git pull origin main
git branch -d feature/project-rename-api
git push origin --delete feature/project-rename-api
```

---

## 5. Edge cases (find your problem here)

**1. "I made changes but I am still on `main`" (nothing committed yet)**
```powershell
git switch -c feature/my-task
```
Your changes come with you. Continue normally.

**2. "I committed on `main` by mistake" (not pushed)**
```powershell
git branch feature/my-task          # saves your commit on a new branch
git reset --hard origin/main        # puts local main back to normal
git switch feature/my-task
```

**3. "GitHub says my branch is out of date / has conflicts"**
```powershell
git fetch origin
git switch feature/my-task
git merge origin/main
```
If Git says `CONFLICT`:
1. Run `git status`. Files under "both modified" have conflicts.
2. Open each file. Find `<<<<<<<`, `=======`, `>>>>>>>`.
3. Keep the correct code (often **both** parts), delete the three marker lines.
4. `git add <file>` then `git commit` (accept the default message), then `npm test`, then `git push`.
5. Not sure which side is right? **Do not guess.** Ask the owner of that file. Use `git merge --abort` to go back to before the merge.

**4. "My `git push` was rejected: `main` is protected"**
You committed on `main`. Do edge case 2, then push the new branch.

**5. "Push rejected: updates were rejected / non-fast-forward" (on your own branch)**
Someone (or you, from another computer) pushed to it. Run `git pull origin feature/my-task`, fix conflicts if any, push again. **Never use `git push --force` on a shared branch.**

**6. "I committed a secret (`.env`, password, token)"**
1. **Stop. Do not just delete the file in a new commit** (the secret stays in history).
2. Tell the manager **immediately**.
3. If it was **not pushed yet**: `git reset --soft HEAD~1`, then `git restore --staged .env`, and commit again without it.
4. If it **was pushed**: treat the secret as stolen. Change the password / generate new JWT secrets / rotate the database password. The manager will clean the history.

**7. "I committed `node_modules` or `uploads`"**
```powershell
git rm -r --cached node_modules
git rm -r --cached backend/uploads
git commit -m "chore: stop tracking node_modules and uploads"
```
(`.gitignore` already blocks them for new files. This fixes a mistake.)

**8. "I want to undo my last commit" (not pushed)**
```powershell
git reset --soft HEAD~1     # commit is undone, your changes stay
```
If it **is pushed**: `git revert <commit-id>` creates an "undo" commit. Do not rewrite shared history.

**9. "Wrong commit message" (not pushed)**
```powershell
git commit --amend -m "fix(auth): correct message"
```

**10. "I changed a file I should not have"**
```powershell
git restore --source=origin/main path/to/file.js
```

**11. "Git will not let me switch branches (uncommitted changes)"**
```powershell
git stash push -m "work in progress"
git switch other-branch
# later
git switch back-branch
git stash pop
```

**12. "I deleted something and need it back" / "I lost my commits"**
```powershell
git reflog          # shows everything you did recently, even "lost" commits
git switch -c rescue <commit-id>
```

**13. "I see `detached HEAD`"**
You checked out a commit, not a branch. If you made no work: `git switch -`. If you made work: `git switch -c rescue-branch`.

**14. "package-lock.json changed and I did not install anything"**
Run `git restore package-lock.json`. Only change it when the manager approved a new package.

**15. "LF will be replaced by CRLF" warnings**
Harmless. `.gitattributes` already handles it. Do not "fix" line endings in files.

**16. "Push rejected: file larger than 100 MB"**
You tried to commit a big file (video, zip, dataset). Remove it with edge case 8, put the name in your notes, and ask the manager how to share it (Google Drive link).

**17. "Tests pass on my laptop but fail on GitHub"**
Open the failed check, read the red lines. Usual reasons: you forgot to commit a file, you rely on something in your `.env`, or a test depends on the order of other tests.

**18. "Two of us need to change the same file"**
Talk in the issue first. Agree who goes first. The second person waits for the merge, then runs edge case 3.

**19. "My PR is huge (more than about 300 changed lines)"**
Split it: first the model, then the controller, then the routes, then the tests. Each as its own PR, in order.

**20. "I want to change a database model / API response"**
This can break teammates. Open an issue first, get approval, and update `backend/docs/API.md` in the same PR.

**21. "I do not know what to do"**
Do not experiment on `main`. Message the manager with the output of `git status` and the exact error text.

---

## 6. Rules for using AI tools ("vibe coding")

AI tools are allowed. Blind copy-paste is not. Before you push AI-written code:

1. **Read every line.** If you cannot explain a line, ask the AI to explain it, or remove it.
2. **Run it and test it.** `npm test` and one manual try in Postman.
3. **Check what else it changed.** Run `git diff`. AI often edits other files, adds packages or removes checks.
4. **Never paste secrets** (`.env` contents, tokens, database links) into any AI chat.
5. **Do not accept these AI "improvements":**
   - a new npm package
   - removing `verifyJWT`, validation or the owner filter to "fix" an error
   - changing tests so they pass instead of fixing the code
   - `try/catch` that hides errors, or `console.log(password)` style debugging
   - rewriting a whole file for a small change
6. **Keep the project style.** Paste this header at the start of your AI chat:

```text
Project rules (follow strictly):
- Node.js ES modules, Express, Mongoose. No new npm packages.
- Controllers use asyncHandler, throw ApiError, reply with ApiResponse.
- Every private route uses verifyJWT. Admin routes also use verifyAdmin.
- Every database query for user data filters by owner: { _id, owner: req.user._id }.
- Validate every input type (typeof string/number/object). Never trust req.body.role.
- Someone else's data must return 404, not the data.
- Do not edit files outside the task. Show only the changed functions.
My task: <write your task here>
```

7. In the PR, write which AI tool you used and what you asked. This is not punishment; it helps the review.

---

## 7. Who owns what (to avoid clashes)

| Area | Folder | Owner |
|---|---|---|
| Backend API, database, auth, admin API | `backend/` | Backend owner |
| Editor UI, image processing in the browser | `frontend/` | Frontend owners |
| Shared API contract | `backend/docs/API.md` | Backend owner writes, frontend reads |

If you need an API that does not exist, open an issue titled `API request: ...`. Do not edit `backend/` yourself unless the issue is assigned to you.

---

## 8. Quick command card

```powershell
git switch main; git pull origin main        # start fresh
git switch -c feature/<name>                 # new branch
git status                                   # what changed?
git diff                                     # see the changes
git add <file1> <file2>                      # choose files
git commit -m "feat(area): message"          # save
git push -u origin feature/<name>            # upload
git fetch origin; git merge origin/main      # update my branch
git log --oneline -10                        # last 10 commits
```
