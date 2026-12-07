/**
 * Owlpost — Google Apps Script for your dedicated newsletter Gmail inbox.
 *
 * Schedule:
 *   1. Runs daily around 9:45 AM (attempt 1)
 *   2. If fewer than EXPECTED_EMAIL_COUNT unread emails are in the inbox, retries in 30 min (attempt 2, ~10:15 AM)
 *   3. If still short, retries once more in 30 min (attempt 3, ~10:45 AM)
 *   4. On attempt 3, sends whatever came in (if >= 1 email) and stops for the day.
 *
 * Script Properties to set in Project Settings -> Script Properties:
 *   - OWLPOST_API_URL       e.g. https://your-app.vercel.app/api/owlpost/deliver
 *   - OWLPOST_SECRET        same secret as OWLPOST_SECRET in Vercel env vars
 *   - EXPECTED_EMAIL_COUNT  3  (bump anytime you subscribe to more newsletters)
 */

var MAX_ATTEMPTS = 3;
var RETRY_DELAY_MS = 30 * 60 * 1000; // 30 minutes

/**
 * Run this ONCE manually from the Apps Script editor to install the daily 9:45 AM trigger.
 */
function installOwlpostTrigger() {
  clearTriggersByHandler_('startOwlpost');
  clearTriggersByHandler_('runOwlpostCheck');

  ScriptApp.newTrigger('startOwlpost')
    .timeBased()
    .everyDays(1)
    .atHour(9)
    .nearMinute(45)
    .create();

  Logger.log('Installed daily Owlpost trigger (~9:45 AM).');
}

/**
 * Daily entry point triggered at ~9:45 AM.
 */
function startOwlpost() {
  var props = PropertiesService.getScriptProperties();
  props.setProperty('ATTEMPT', '1');
  clearTriggersByHandler_('runOwlpostCheck');
  runOwlpostCheck();
}

/**
 * Checks unread inbox emails and either delivers them to Owlpost or schedules a 30-min retry.
 */
function runOwlpostCheck() {
  clearTriggersByHandler_('runOwlpostCheck');

  var props = PropertiesService.getScriptProperties();
  var apiUrl = props.getProperty('OWLPOST_API_URL');
  var secret = props.getProperty('OWLPOST_SECRET');
  var expectedCount = parseInt(props.getProperty('EXPECTED_EMAIL_COUNT') || '3', 10);
  var attempt = parseInt(props.getProperty('ATTEMPT') || '1', 10);

  if (!apiUrl || !secret) {
    throw new Error('Missing OWLPOST_API_URL or OWLPOST_SECRET in Script Properties.');
  }

  var today = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
  if (props.getProperty('LAST_SENT_DATE') === today) {
    Logger.log('Owlpost already delivered for ' + today + '. Skipping.');
    return;
  }

  var threads = GmailApp.search('is:unread in:inbox newer_than:1d');
  var count = threads.length;
  var hasEnough = count >= expectedCount;
  var isFinalAttempt = attempt >= MAX_ATTEMPTS;

  Logger.log(
    'Owlpost attempt ' + attempt + '/' + MAX_ATTEMPTS + ': found ' + count + '/' + expectedCount + ' unread email(s).'
  );

  // Wait 30 minutes if we don't have all expected emails yet and still have retries left
  if (!hasEnough && !isFinalAttempt) {
    props.setProperty('ATTEMPT', String(attempt + 1));
    ScriptApp.newTrigger('runOwlpostCheck')
      .timeBased()
      .after(RETRY_DELAY_MS)
      .create();
    Logger.log('Scheduled retry #' + (attempt + 1) + ' in 30 minutes.');
    return;
  }

  // Final attempt and still zero emails -> give up for today
  if (count === 0) {
    props.setProperty('ATTEMPT', '1');
    Logger.log('No unread emails arrived by final attempt. Giving up until tomorrow.');
    return;
  }

  // Build payload from all unread emails
  var emails = threads.map(function (thread) {
    var messages = thread.getMessages();
    var msg = messages[messages.length - 1];
    return {
      subject: msg.getSubject() || '(No subject)',
      from: msg.getFrom() || 'unknown',
      body: msg.getPlainBody() || msg.getBody() || ''
    };
  });

  var response = UrlFetchApp.fetch(apiUrl, {
    method: 'post',
    contentType: 'application/json',
    headers: {
      Authorization: 'Bearer ' + secret
    },
    payload: JSON.stringify({
      date: today,
      emails: emails
    }),
    muteHttpExceptions: true
  });

  var status = response.getResponseCode();
  var responseText = response.getContentText();

  if (status >= 200 && status < 300) {
    GmailApp.markThreadsRead(threads);
    GmailApp.moveThreadsToArchive(threads);
    props.setProperty('LAST_SENT_DATE', today);
    props.setProperty('ATTEMPT', '1');
    Logger.log('Owlpost delivered ' + emails.length + ' email(s) for ' + today + '.');
  } else {
    Logger.log('Owlpost API error (' + status + '): ' + responseText);
    if (!isFinalAttempt) {
      props.setProperty('ATTEMPT', String(attempt + 1));
      ScriptApp.newTrigger('runOwlpostCheck')
        .timeBased()
        .after(RETRY_DELAY_MS)
        .create();
    }
  }
}

function clearTriggersByHandler_(handlerName) {
  var triggers = ScriptApp.getProjectTriggers();
  for (var i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === handlerName) {
      ScriptApp.deleteTrigger(triggers[i]);
    }
  }
}
