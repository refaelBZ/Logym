const express = require('express');
const validator = require('validator');
const Waitlist = require('./waitlist.model');
const { waitlistRateLimit } = require('./rateLimit');

const router = express.Router();
const MAX_LEN = 200;
const UTM_KEYS = ['source', 'medium', 'campaign', 'content', 'term'];

function optionalString(value) {
  if (value == null || value === '') return { ok: true, value: undefined };
  if (typeof value !== 'string') return { ok: false };
  const trimmed = value.trim();
  if (trimmed.length === 0) return { ok: true, value: undefined };
  if (trimmed.length > MAX_LEN) return { ok: false };
  return { ok: true, value: trimmed };
}

router.post('/', waitlistRateLimit, async (req, res) => {
  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};

    if (typeof body.company === 'string' && body.company.trim().length > 0) {
      return res.status(200).json({ ok: true });
    }

    const rawEmail = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (
      !rawEmail ||
      rawEmail.length > MAX_LEN ||
      !validator.isEmail(rawEmail)
    ) {
      return res.status(400).json({ ok: false, error: 'invalid_email' });
    }

    const source = optionalString(body.source);
    const page = optionalString(body.page);
    if (!source.ok || !page.ok) {
      return res.status(400).json({ ok: false });
    }

    let utm;
    if (body.utm != null) {
      if (typeof body.utm !== 'object' || Array.isArray(body.utm)) {
        return res.status(400).json({ ok: false });
      }
      utm = {};
      for (const key of UTM_KEYS) {
        const field = optionalString(body.utm[key]);
        if (!field.ok) return res.status(400).json({ ok: false });
        if (field.value) utm[key] = field.value;
      }
      if (Object.keys(utm).length === 0) utm = undefined;
    }

    await Waitlist.create({
      email: rawEmail,
      source: source.value,
      page: page.value,
      utm,
    });

    return res.status(200).json({ ok: true });
  } catch (error) {
    if (error && error.code === 11000) {
      return res.status(200).json({ ok: true });
    }
    console.error('waitlist signup failed');
    return res.status(500).json({ ok: false });
  }
});

module.exports = router;
