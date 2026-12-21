// assets/bridge.js (CDO platform)
//
// The labs run unchanged inside the platform's activity page (an iframe of the same site).
// This file replaces the scripts the labs used on their own site:
//   firebase-config.js, candidate-auth.js, lab-storage.js, course-lock.js, formateur-auth.js.
// Everything goes through the platform page that holds the lab (window.parent.__cdoLab):
//   - the signed-in account (no separate sign-in),
//   - results saved as the participant's submission of the activity (Firestore, with the platform's rules),
//   - lab open or closed = the activity's status in the platform,
//   - retakes = attempts the professor allows in the platform,
//   - the trainer dashboard only for the professor (no password in the page).
// Nothing is kept in the browser's local storage.
(function () {
  "use strict";
  var host = null;
  try { host = window.parent && window.parent !== window ? window.parent.__cdoLab : null; } catch (e) { host = null; }
  var labId = function () { return window.LAB_ID || ""; };
  var ok = !!(host && host.lab === labId());

  // Outside the platform: back to the platform's home page.
  if (!ok) {
    window.CandidateAuth = {
      requireAuth: function () { location.replace("../../../"); return Promise.resolve(null); },
      pathToRoot: function () { return "../../../"; },
    };
    return;
  }

  var prof = host.role === "professor";

  // No participant data in local storage (the lab engine keeps the display name there).
  try {
    var set0 = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) { if (k === "participant_name") return; return set0.call(this, k, v); };
  } catch (e) { /* ignore */ }

  window.CandidateAuth = {
    requireAuth: function () { return Promise.resolve({ uid: host.user.uid, displayName: host.user.displayName, email: "" }); },
    pathToRoot: function (f) { return "../../../" + (f || ""); },
    currentUser: function () { return { uid: host.user.uid, displayName: host.user.displayName }; },
  };

  window.CourseLock = { isUnlocked: function () { return Promise.resolve(!!host.isOpen()); } };

  window.ensureFormateurAccess = function () {
    if (prof) { try { sessionStorage.setItem("formateur_ok", "1"); } catch (e) { /* ignore */ } }
    else alert("Le tableau de bord est réservé au professeur.");
    return Promise.resolve(prof);
  };

  window.storage = {
    set: function (key, value) { return host.set(key, value); },
    get: function (key) { return host.get(key); },
    list: function () { return host.list(); },
    clear: function () { return Promise.reject(new Error("disabled")); },
  };

  // Retakes: the lab engine reads retakes/{lab}/{uid}/remaining. Here it comes from the attempts the professor allows.
  window.firebase = {
    apps: [1],
    database: function () {
      return {
        ref: function () {
          return {
            get: function () {
              return host.retakes().then(function (n) {
                return { exists: function () { return true; }, val: function () { return { remaining: n }; } };
              });
            },
            transaction: function () { return Promise.resolve(); }, // the new attempt is counted when the result is saved
          };
        },
      };
    },
  };

  // Participant details open in the same frame (no new tab); "close" goes back to the dashboard.
  window.open = function (url) {
    if (typeof url === "string" && url.indexOf("?pdetail=") >= 0) { location.href = url; return null; }
    return null;
  };
  window.close = function () {
    try { sessionStorage.setItem("lab_last_view:" + labId(), "dash"); } catch (e) { /* ignore */ }
    location.href = location.pathname;
  };

  // Hide what does not apply here: QR / share block, erase-all button, trainer card for participants.
  var css = "#qr-block{display:none!important}button[onclick*='resetDatabase']{display:none!important}"
    + (prof ? "" : ".role-card.formateur{display:none!important}");
  var st = document.createElement("style");
  st.textContent = css;
  document.head.appendChild(st);

  document.addEventListener("DOMContentLoaded", function () {
    // "Terminer" returns to the module page in the platform. (LabEngine is a global const, not a window property.)
    try { LabEngine.finishToParcours = function () { host.done(); }; } catch (e) { /* ignore */ }
    // The "already done / retake allowed" banner is put in the summary box before the lab draws its summary, and each
    // lab's renderParticipantSummary replaces the box's content: keep the banner on top so "Repasser le lab" shows.
    var cfg = window.LabConfig;
    if (cfg && typeof cfg.renderParticipantSummary === "function") {
      var draw = cfg.renderParticipantSummary;
      cfg.renderParticipantSummary = function (container, record) {
        var before = Array.prototype.slice.call(container.childNodes);
        draw.call(cfg, container, record);
        for (var i = before.length - 1; i >= 0; i--) if (!container.contains(before[i])) container.insertBefore(before[i], container.firstChild);
      };
    }
    var back = document.querySelector("#view-detail .link-back");
    if (back) back.textContent = "← Tableau de bord";
    if (prof) {
      var note = document.createElement("p");
      note.className = "landing-note";
      note.textContent = "Aperçu professeur : si vous jouez le lab, votre résultat n'est pas enregistré.";
      var panel = document.querySelector(".landing-panel");
      if (panel) panel.appendChild(note);
    }
  });
})();
