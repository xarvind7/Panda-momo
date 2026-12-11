import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GUEST_CHECKIN_HINDI_PROMPT,
  formatOrderVoiceAlert,
  formatCallVoiceAlert,
  formatPaymentRequestVoiceAlert,
} from './voicePrompts';

test('Guest check-in Hindi voice prompt matches the exact required phrasing', () => {
  assert.equal(
    GUEST_CHECKIN_HINDI_PROMPT,
    'Kripya yahan apna naam likhen. Aur yahan pe mobile number likhen'
  );
});

test('formatOrderVoiceAlert announces table number for new and approved orders', () => {
  const newOrderMsg = formatOrderVoiceAlert(8, false);
  assert.match(newOrderMsg, /Table number 8 pe order aa gaya/i);
  assert.match(newOrderMsg, /Table number 8 se order aaya hai/i);

  const approvedMsg = formatOrderVoiceAlert(3, true);
  assert.match(approvedMsg, /Table number 3/i);
  assert.match(approvedMsg, /order/i);
});

test('formatCallVoiceAlert announces exact Hindi voice message for Waiter, Water, Bill, and custom requests', () => {
  assert.equal(
    formatCallVoiceAlert(5, 'Waiter'),
    'Table number 5 ne waiter ko bulaya hai'
  );
  assert.equal(
    formatCallVoiceAlert(10, 'Water'),
    'Table number 10 ne paani ke liye waiter ko bulaya hai'
  );
  assert.equal(
    formatCallVoiceAlert(10, 'Paani'),
    'Table number 10 ne paani ke liye waiter ko bulaya hai'
  );
  assert.equal(
    formatCallVoiceAlert(4, 'Bill'),
    'Table number 4 ne bill ke liye waiter ko bulaya hai'
  );
  assert.equal(
    formatCallVoiceAlert(7, 'Extra Chutney'),
    'Table number 7 ne Extra Chutney ke liye waiter ko bulaya hai'
  );
});

test('formatPaymentRequestVoiceAlert announces table payment submission', () => {
  const msg = formatPaymentRequestVoiceAlert(6, 'UPI');
  assert.match(msg, /Table number 6/i);
  assert.match(msg, /UPI/i);
});
