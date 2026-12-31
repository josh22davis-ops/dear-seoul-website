// THIS IS THE FILE TO EDIT.
// Change what's between the quotes, and save.
// Leave the commas, quotes and brackets where they are.

window.SITE = {
  // false turns the site into a preview: the order form sends nothing.
  live: true,

  // Where orders are sent: the web address from the order sheet setup.
  // While it is empty, the site says online orders open soon.
  orderAddress: "",

  // Where "book us" requests are sent: the same web address from the sheet setup.
  // While it is empty, the form says bookings open soon and can’t be sent.
  bookAddress: "",

  // The small line under "Choose your bias".
  // Change it if you stop roasting after each order.
  roastNote: "Roasted by us in Omaha, fresh for your order.",

  // Prices are numbers, such as 20. Use null to show no price.
  bagSize: "12 oz",
  bagPrice: 20,

  // Monthly orders: the price per month for 1, 2, 3 and 4 bags.
  // Bigger orders pay the 4-bag price for each bag, so 5 bags is 5 x $16.
  monthly: [18, 35, 50, 64],

  coffees: [
    { name: "안녕, Morning!", detail: "Light roast", image: "images/bag-1.webp" },
    { name: "Hwayeong’s Favorite", detail: "Medium roast", image: "images/bag-2.webp" },
    { name: "Café in Hongdae", detail: "Medium-dark roast", image: "images/bag-3.webp" },
  ],
  pouch: { name: "Iced coffee pouch", price: null },

  // How people can get their coffee. Remove a line to turn that choice off.
  pickup: ["Local delivery", "Pick up at a pop-up"],

  // Pop-ups show in pink on the calendar. Copy this line for each one, without the two slashes:
  // { date: "2027-01-16", what: "Pop-up at Place Name, 9 AM to noon" },
  popups: [
  ],

  // Paste the full web address of each page. An empty one stays hidden.
  socials: {
    Instagram: "https://www.instagram.com/dearseoulcoffee/",
    TikTok: "https://www.tiktok.com/@dearseoulcoffee",
    Facebook: "",
  },

  // Optional recordings of the Korean phrases, such as "audio/han-mogeum.mp3".
  // Without one, "Hear it" uses the visitor's own device voice.
  recordings: { a: "audio/han-mogeum.mp3", b: "audio/keopi-juseyo.mp3" },
};
