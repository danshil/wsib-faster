export default defineContentScript({
  matches: ["https://providerportal.telushealth.com/disclaimer"],
  allFrames: true,
  main() {
    const observer = new MutationObserver((mutationList, observer) => {
      const button = document.querySelector(
        "button#shellrewrite_disclaimer_legaldisclaimer_button_accept"
      );
      if (button && !button.disabled) {
        button.click();
        console.log(mutationList);
        observer.disconnect();
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
  },
});
