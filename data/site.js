/**
 * Business details shared by every page (exposed to Pug through app.locals.site).
 * Contact info + hours come from the client's menu PDF.
 * Ordering URLs are PLACEHOLDERS until the client sends their store links.
 */
module.exports = {
  name: 'Downtown Donuts',
  founded: 1992,
  address: { street: '123 Main Street', city: 'Downtown' },
  phone: '(555) 867-5309',
  phoneHref: 'tel:+15558675309',
  cateringEmail: 'catering@downtowndonuts.com',
  // day: 0 = Sunday ... 6 = Saturday. Times are 24h "HH:MM". Used by the "Open now" badge.
  hours: [
    { label: 'Monday – Friday', days: [1, 2, 3, 4, 5], open: '06:00', close: '18:00', display: '6 AM – 6 PM' },
    { label: 'Saturday – Sunday', days: [0, 6], open: '07:00', close: '16:00', display: '7 AM – 4 PM' }
  ],
  orderLinks: [
    { service: 'Uber Eats', url: 'https://www.ubereats.com/', id: 'ubereats' },
    { service: 'DoorDash', url: 'https://www.doordash.com/', id: 'doordash' },
    { service: 'Grubhub', url: 'https://www.grubhub.com/', id: 'grubhub' }
  ],
  social: [
    { service: 'Instagram', url: 'https://www.instagram.com/' },
    { service: 'Facebook', url: 'https://www.facebook.com/' }
  ],
  directionsUrl: 'https://www.google.com/maps/search/?api=1&query=123+Main+Street'
};
