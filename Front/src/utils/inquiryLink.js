// WhatsApp link for "اتصل للاستعلام": opens the clinic's WhatsApp with a fixed message and the service name.
export function inquiryHref(clinic, serviceName) {
  let number = String(clinic?.phoneNumbers?.[0] || '').replace(/[^0-9]/g, '');
  if (!number) return '';
  if (number.startsWith('01') && number.length === 11) number = `2${number}`;
  return `https://wa.me/${number}?text=${encodeURIComponent(`أود الاستعلام عن ${serviceName}`)}`;
}

// The lab has its own WhatsApp inquiry number (not the clinic phone).
export const LAB_WHATSAPP_NUMBER = '201034412941';
export const labInquiryHref = () => `https://wa.me/${LAB_WHATSAPP_NUMBER}?text=${encodeURIComponent('أود الاستعلام عن التحاليل')}`;
