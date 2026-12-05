// WhatsApp link for "اتصل للاستعلام": opens the clinic's WhatsApp with a fixed message and the service name.
export function inquiryHref(clinic, serviceName) {
  let number = String(clinic?.phoneNumbers?.[0] || '').replace(/[^0-9]/g, '');
  if (!number) return '';
  if (number.startsWith('01') && number.length === 11) number = `2${number}`;
  return `https://wa.me/${number}?text=${encodeURIComponent(`أود الاستعلام عن ${serviceName}`)}`;
}
