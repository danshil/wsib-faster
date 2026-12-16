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

## Page structure

- The outer page is `https://providerportal.telushealth.com/external/wsib-submit-new-wsib-form`,
  a single-page app.
- The forms load in the iframe `#external-app-iFrame` from
  `https://hsmportal.telushealth.com/reports/…` (Struts `*.do` pages, e.g.
  `GenericForm.do`). Most features run in that frame.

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
