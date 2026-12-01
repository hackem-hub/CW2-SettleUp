# SplitWise — Add Expense feature (learning/demo files)

## Files
- `index.html` — a small dashboard demo plus the Add Expense modal.
- `add-expense.css` — styles for the demo and modal.
- `add-expense.js` — modal events, form validation, equal split calculation, and browser storage.

## Try it locally
1. Download all three files into the same folder.
2. Open `index.html` in a browser.
3. Click **Add Expense**.
4. Enter a description and amount, choose a group and payer, select participants, then click **Calculate split**.
5. Click **Save Expense**. The new item appears in Recent Activity.
6. Refresh the page. The demo expense should still be there because it is stored in this browser's `localStorage`.

## Important before adding this to the team's existing app
These files are a standalone demo, not a drop-in replacement for the team's dashboard. Keep the team's existing dashboard files.

The integration points are:
- Copy the modal markup in `index.html` (the section beginning `<!-- Add Expense modal -->`) into the team's existing page, usually just before `</body>`.
- Add a link to `add-expense.css` in the team's `<head>`.
- Add the script near the end of the page or use `<script src="add-expense.js" defer></script>`.
- The existing Add Expense button must have `id="addExpenseBtn"`, or update that ID in `add-expense.js`.
- The existing dashboard should have an activity container with `id="activityList"` if you want this demo renderer to display expenses there. Do not replace an existing activity renderer without coordinating with the team.
- The demo uses fixed example group and member names. Replace the `<option>` and checkbox values with real group/member data from your team's application.
- The demo's `localStorage` is browser-specific. It does not sync expenses to teammates or other users. If the project has a backend/API, the save function should call that API instead.

## Learning outline
1. HTML gives the modal its form fields and controls.
2. CSS styles the page and modal.
3. JavaScript listens for clicks and form submission.
4. `getSelectedPeople()` reads checked participant boxes.
5. `calculateEqualShares()` splits the amount into cents/pence and distributes any remainder.
6. The submit handler validates the fields and creates an expense object.
7. `JSON.stringify()` and `localStorage.setItem()` save the array in this browser.
8. `renderExpenses()` updates the Recent Activity area.

## Example
For a total of £10 shared by 3 people, the shares are £3.34, £3.33 and £3.33. This ensures the shares add up exactly to £10.00.
