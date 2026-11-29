function areConsentsLoaded() {
  return !!(window.OneTrust && window.OnetrustActiveGroups);
}

function acceptLtp() {
  window.localStorage.setItem(
    'uc.ltp',
    JSON.stringify({
      domain: window.location.host || window.location.origin,
      timestamp: new Date().toISOString(),
      country: window.OneTrust.geolocationResponse?.country || window.OneTrust.getGeolocationData?.().country,
      state: window.OneTrust.geolocationResponse?.state || window.OneTrust.getGeolocationData?.().state,
      userAgent: window.navigator.userAgent,
      clientId: window.OneTrust.getDataSubjectId() || 'unknown'
    })
  );
  const updateEvent = new Event('uc.ltp.accept');

  window.dispatchEvent(updateEvent);
}

function areLtpAccepted(config = window.GEP_UC?.config) {
  if (!config?.ackTermsEnforce) {
    return true;
  }

  if (config?.withUCL) {
    if (!window.WBD.UserConsent) {
      throw new Error('areLtpAccepted called before UCL has been initialized');
    }
    const ucl = window.WBD.UserConsent;

    return !ucl.getAckTermsEnforced() || !ucl.getAckTermsInRegion() || !ucl.getAckTermsNeeded();
  }

  function clearAcceptance() {
    window.localStorage.removeItem('uc.ltp');
  }

  function isRequiredInRegion() {
    if (!window.OneTrust) {
      console.error('isRequiredInRegion called before OneTrust has been initialized');
      return true;
    }

    const ackTermsRequiredRegions = ['US', 'PR', 'VI', 'GU', 'AS', 'UM', 'MP'];

    return ackTermsRequiredRegions.includes((window.OneTrust.geolocationResponse || window.OneTrust.getGeolocationData?.())?.country);
  }

  const acceptanceRaw = window.localStorage.getItem('uc.ltp');

  if (acceptanceRaw) {
    let acceptanceParsed;

    try {
      acceptanceParsed = JSON.parse(acceptanceRaw);
    } catch {
      clearAcceptance();
      return !isRequiredInRegion();
    }

    if (!acceptanceParsed.domain || !acceptanceParsed.timestamp || !acceptanceParsed.country || !acceptanceParsed.userAgent || !acceptanceParsed.clientId) {
      clearAcceptance();
      return !isRequiredInRegion();
    }

    const acceptedTime = new Date(acceptanceParsed.timestamp).getTime();

    if (Number.isNaN(acceptedTime) || Date.now() - acceptedTime > 60 * 60 * 24 * 365 * 2 * 1000) {
      // two year expiration
      clearAcceptance();
      return !isRequiredInRegion();
    }

    return true;
  }

  return !isRequiredInRegion();
}

function isUserInConsentState(vendor, config = window.GEP_UC?.config) {
  if (!window.OnetrustActiveGroups) {
    console.error('isUserInConsentState called before OneTrust has been initialized');
    return false;
  }

  if (!config?.vendor?.[vendor]?.otUcStates?.length) {
    console.error(`No OneTrust config provided for vendor ${vendor}`);
    return false;
  }

  return (
    config?.vendor?.[vendor].otUcStates.every((category) => window.OnetrustActiveGroups.split(',').includes(category))
    && areLtpAccepted(config)
  );
}

/**
 * https://wbddigital.atlassian.net/wiki/spaces/CP/pages/2343731591/User+Consent+Legal+Terms+and+Privacy+Mechanism#Dealing-with-Bots-and-SEO
 */
function isVisitorABot() {
  return !!(
    window.navigator.userAgent
    && window.navigator.userAgent.search(
      /(adsbot-google(?:-mobile)?|applebot(?:-extended)?|bing(?:bot|preview)|bluesky cardyb|duckduckbot|facebook(?:bot|catalog|externalhit)|google-(?:extended|inspectiontool|cloudvertexbot)|googlebot(?:-image|-news|-video)?|googleother(?:-image|-video)?|linkedinbot|meta-external(?:agent|fetcher)|(?:mediapartners|storebot)-google|twitterbot|yahoo! slurp|yandex(?:additional|additionalbot|bot)?)/i
    ) >= 0
  );
}

function callAfterConsent(callback, vendor) {
  let invoked = false;

  function maybeInvoke() {
    if (!invoked && window.OnetrustActiveGroups && window.GEP_UC.isUserInConsentState(vendor)) {
      callback();
      invoked = true;
      return true;
    }
    return false;
  }

  maybeInvoke();

  window.addEventListener('uc.ot.load', maybeInvoke);
  window.addEventListener('uc.ltp.accept', maybeInvoke);
}

/**
 * For exposing these functions to external scripts, eg theme-specific ltp-consent.js scripts and hbo microsites
 * window.GEP_UC.config is set for GEP in the render-engine page template; other scripts should set this themselves
 */
function makeFunctionsPublic() {
  if (typeof window === 'undefined') {
    return;
  }

  window.GEP_UC = window.GEP_UC || {};

  window.GEP_UC.areConsentsLoaded = areConsentsLoaded;
  window.GEP_UC.acceptLtp = acceptLtp;
  window.GEP_UC.areLtpAccepted = areLtpAccepted;
  window.GEP_UC.isUserInConsentState = isUserInConsentState;
  window.GEP_UC.isVisitorABot = isVisitorABot;
  window.GEP_UC.callAfterConsent = callAfterConsent;
}

makeFunctionsPublic();
