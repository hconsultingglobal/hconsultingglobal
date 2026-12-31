/* H-CON prelaunch settings. Confirm the Apps Script contract before publishing. */
window.HCON_CONFIG = {
  phase: "prelaunch",
  previewMode: false, // Set true for UI-only testing; no POST is sent.
  gtmId: "GTM-NH78BM9G", // Add the approved GTM container ID after consent configuration.
  appsScriptUrl: "https://script.google.com/macros/s/AKfycbx_Se11uF79ZJdz5ks_px2hm7URpw1GiBQxtiaMLnlGj5CIhVBFaNdXrjE3V6T6yH-Fxw/exec",
  // Change the values below to match e.parameter keys in doPost(e).
  fieldMap: { name: "name", email: "email", company: "company", service: "service", message: "message" }
};
