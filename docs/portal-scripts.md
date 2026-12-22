# The portal's own scripts (excerpts)

WSIB Faster works around the portal's JavaScript, which is not in the
repository: the saved pages in `test/fixtures/portal/` have no scripts. This
page quotes the parts that explain choices in the code, so later work does
not have to guess where a number or a workaround came from.

## Where these come from

The owner saved four pages with Chrome's "Save page as… (complete)" and
shared them for review on 2026-12-16. They were read on the review machine
and are not in the repository.

| Capture | Page | WSIB Faster running? |
|---|---|---|
| 1 | FAF, page 1 (Worker Details) | Yes: the page shows its changes (widened boxes, a second row of form buttons) |
| 2 | Form 8, page 1 (Worker Details) | Yes, as above |
| 3 | Form 8, page 3 (Clinical) | No |
| 4 | Form 8, page 4 (Treatment and RTW) | No |

Each capture holds the outer portal page and, in `EntryAction.html`, the
iframe's page and its `common.js`. Only code and element names are quoted
here (as written, trailing spaces aside): no form values, session tokens,
names or IDs. Prettier skips this file so the quotes stay as written. The captures also include
Google Tag Manager, which is not relevant.

On 2026-12-22 the owner sent more, with WSIB Faster turned off and no
patient details: the page for starting a form, Form 8 pages 1, 2 and 4, FAF
pages 1, 3 and 4, and FAF page 1 again after moving to another page and back.
They were read outside the repository and are not in it. Their `common.js`
has the functions quoted below.

**These saves can hold a sign-in token.** Chrome fetches the outer page's
module script again when it saves "Webpage, Complete", and gets the sign-in
page instead: `index-….js.download` is then a web page with an `id_token` for
the user's session, not code. Delete every `index-*.js.download` before
sharing or opening a capture. The outer page's own code cannot be had this way.

## Page structure

- The outer page is `https://providerportal.telushealth.com/external/wsib-submit-new-wsib-form`,
  a single-page app.
- The forms load in the iframe `#external-app-iFrame` from
  `https://hsmportal.telushealth.com/reports/…` (Struts `*.do` pages, e.g.
  `GenericForm.do`). Most features run in that frame.

- Moving between pages, saving, submitting and leaving all post the form to
  `/reports/GenericForm.do?actionType=…` (`switchFormPage&page=<n>`,
  `saveForm`, `submitForm`, `exitForm`), and the server sends a new page. A new
  form's first page comes from `/reports/FormSearchAction.do`, with no page
  number.

## What is in the fields when a page opens

- **No script fills the fields.** In the captured pages the inline scripts only
  define functions and attach date pickers, so what a field holds on opening
  came from the server.
- **The server shows again what was entered.** FAF page 1 was captured twice
  for the same form: new, with the countries, provinces and "discussed return
  to work" empty, and after moving to another page and back, with Canada,
  Ontario and Yes chosen. WSIB Faster was off for both captures; those are its
  defaults, so it probably filled them in between. The same after saving,
  leaving and reopening a form is likely but not seen.
- **A country that was kept brings its province list**, already in the page. On
  a new form the list is empty until `triggerProvinceChange` runs.
- **On a new form, the portal pre-fills only the name and address.** Form 8,
  page 2: `professionalName`, `provStreet`, `provCity`, `provCountryCode`,
  `provProvince` and `provPostalCode` are filled (and `HSTAmountBilled` is
  0.00); `invoiceNum`, `HSTRegistrationNumber`, `provPhoneNumber` and
  `provFaxNumber` are blank. The saved FAF page 2 in `test/fixtures/portal/`
  shows the same. Form 8, page 4: `standardDesignation` and
  `providerSignature` are blank.
- **The Form ID does not tell a new form from a reopened one.** It is plain
  text in the table above the form ("Form ID:"), and a new form already has
  one, with "Form Status: PENDING".

## Text limits: `check_length`

`common.js` trims a text area to `maxLen` characters:

```js
function check_length(txtarea, maxLen){
	if (txtarea.value.length >= maxLen) {
		// Reached the Maximum length so trim the textarea
		txtarea.value = txtarea.value.substring(0, maxLen);
	}
}
```

The pages call it on three text areas, on `onmouseout`, `onkeyup` and
`onblur`:

| Field | Page | Call |
|---|---|---|
| `dataElements(understandingDesc)` | Form 8, page 3 | `check_length(this, 120)` |
| `dataElements(diagnosis)` | Form 8, page 3 | `check_length(this, 55)` |
| `dataElements(treatmentPlanDetails)` | Form 8, page 4 | `check_length(this, 90)` |

These are the limits in `textareaLimits` (`portal/fields.ts`). WSIB Faster
sets them as `maxlength`, so typing stops at the limit instead of the portal
cutting the text later without a word.

## Provinces: `triggerProvinceChange`

The country menus call it on `onchange`, e.g.
`triggerProvinceChange('countrySelectId','provinceSelectId')` on Form 8 and
`triggerProvinceChange('workerCountrySelectId','workerProvinceSelectId')` /
`('employerCountrySelectId','employerProvinceSelectId')` on the FAF. It is
synchronous: it rebuilds the province list from `provincesList`, a list in
the page.

```js
function triggerProvinceChange(countryElementId, provinceElementId) {
	    var countryElement = document.getElementById(countryElementId);
	    var provinceElement = document.getElementById(provinceElementId);
	    provinceElement.options.length = 0;
		var currentCountryCode = countryElement.options[countryElement.selectedIndex].value;
		provinceElement.options[0]=new Option( '   --- Select a Province/State ---   ','');
		var provinceIndex=1;
		for (var i = 0; i < provincesList.length; i++) {
			var provinceInfo=provincesList[i];
			if(provinceInfo[0]==currentCountryCode){
				provinceElement.options[provinceIndex]=new Option(provinceInfo[2], provinceInfo[1]);
				provinceIndex++;
			}
		}
	}
```

The saved fixtures have no scripts, so their province lists stay empty.

## Show and hide: `toggleBox`

There are two versions. `common.js` (and Form 8's page) hide the box when
`checked` is truthy:

```js
function toggleBox(divID, checked) {
	if (checked) {iState = "hidden";} else {iState = "visible";}
	var obj = document.getElementById(divID);
	obj.style.visibility = iState;
}
```

The FAF's page defines its own, which hides only for `"Y"`:

```js
function toggleBox(divID, checked) {
	if (checked == "Y") {iState = "hidden";} else {iState = "visible";}
	var obj = document.getElementById(divID);
	obj.style.visibility = iState;
}
```

Callers:

- FAF, "discussed return to work" radios (`dataElements(rtwDiscussion)`):
  `onfocus="toggleBox('whenHide', this.value)"`. The handler runs on
  **focus**, not click, so `features/discussed-rtw.ts` dispatches a `focus`
  event after its click. Form 8's `dataElements(rtwDiscuss)` radios have no
  handler.
- Form 8, page 4, return-to-work duties:
  `dataElements(RTWResumeDuties)` →
  `onclick="toggleBox('whenHideReg', !this.checked)"`;
  `dataElements(RTWModifiedDuties)` → `toggleBox('whenHideMod', !this.checked)`;
  `dataElements(RTWWorkplaceInjury)` → `toggleBox('whenHideInj', !this.checked)`.
  Ticking with `click()` runs these.

## Functional abilities: `checkOnly`

Each "able to" / "unable to" box has `onclick="checkOnly(this);"`, which
unticks its partner:

```js
function checkOnly(currentCheckBox){
	var currentCheckBoxName=currentCheckBox.name;
	var searchCheckBoxName="";
	if (currentCheckBoxName.indexOf("AbleTo") !=-1) {
		searchCheckBoxName=currentCheckBoxName.replace("AbleTo", "UnableTo");
	}
	else if (currentCheckBoxName.indexOf("UnableTo") !=-1){
		searchCheckBoxName=currentCheckBoxName.replace("UnableTo", "AbleTo");
	}
	if (currentCheckBox.checked){
		var frm=currentCheckBox.form;
	   	for (var i=0; i<frm.elements.length; i++){
	      	if (frm.elements[i].name==searchCheckBoxName){
	        	if (frm.elements[i].checked){
	         		frm.elements[i].checked=false;
	        	}
	     	}
	  	}
	  	currentCheckBox.checked=true;
	}
	else{
		currentCheckBox.checked=false;
	}
}
```

## Form buttons: `disableButtons` / `enableButtons`

While it saves or moves between pages, the portal disables its buttons by
id, with `document.getElementById`:

```js
function disableButtons(){

	if (document.getElementById("previousButton"))
		document.getElementById("previousButton").disabled=true;

	if (document.getElementById("editButton"))
		document.getElementById("editButton").disabled=true;

	if (document.getElementById("saveButton"))
		document.getElementById("saveButton").disabled=true;

	if (document.getElementById("submitButton"))
		document.getElementById("submitButton").disabled=true;

	if (document.getElementById("cancelButton"))
		document.getElementById("cancelButton").disabled=true;

	if (document.getElementById("printViewButton")){
		document.getElementById("printViewButton").disabled=true;
	}

	document.getElementById("viewHistoryButton").disabled=true;
	document.getElementById("exitButton").disabled=true;

	if (document.getElementById("nextButton"))
		document.getElementById("nextButton").disabled=true;

}
```

```js
function enableButtons(){

	if (document.getElementById("previousButton"))
		document.getElementById("previousButton").disabled=false;


	document.getElementById("printViewButton").disabled=false;
	document.getElementById("viewHistoryButton").disabled=false;
	document.getElementById("exitButton").disabled=false;

	if (document.getElementById("nextButton"))
		document.getElementById("nextButton").disabled=false;

}
```

`getElementById` returns the first element with an id. The copies that
`features/double-navigation.ts` puts above the form therefore use their own
ids (`wsib-faster-top-…`), and follow the originals' `disabled` state.

The buttons themselves (`<button>`, each with `onmouseover="goLite(this)"`
and `onmouseout="goDim(this)"`):

| id / name | `onclick` |
|---|---|
| `previousButton` | `switchTab('GenericForm', <page − 1>, '/reports')` |
| `saveButton` | `saveForm('GenericForm', '/reports')` |
| `submitButton` | `submitForm('GenericForm', '/reports')` |
| `cancelButton` | `confirmCancel('GenericForm', '/reports')` |
| `printViewButton` | `printForm('GenericForm', '/reports')` |
| `viewHistoryButton` | `viewHistory('GenericForm', '/reports')` |
| `exitButton` | `confirmExit('GenericForm', '/reports')` |
| `nextButton` | `switchTab('GenericForm', <page + 1>, '/reports')` |

## "Create a new Form" and "View / edit" buttons

Shown on every form page, above the form:

| name | `onclick` |
|---|---|
| `createViewButton` (`type="button"`, "Create a new Form") | `document.location.href='/reports/FormSearchAction.do?action=createtab';` |
| `viewButton` (`type="button"`) | `document.location.href='/reports/FormSearchAction.do?action=viewedittab';` |

WSIB Faster never clicks these. Its "Start a new form by default" feature
only picks "Create a new Form" in the "Please select a function" menu
(`select#userAction`).
