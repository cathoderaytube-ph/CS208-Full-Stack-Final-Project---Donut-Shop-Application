/**
 * Menu data transcribed from the client's PDF (downtown_donuts_menu.pdf).
 * Keeping it as data (instead of hard-coding HTML) means the client could later
 * move it into the database without touching the templates.
 */
module.exports = {
  donuts: [
    { name: 'Classic Glazed', price: 2.5, description: 'Our legendary original – light, fluffy, and perfectly glazed', tag: 'Fan favorite' },
    { name: 'Maple Bacon Bar', price: 3.75, description: 'Rich maple glaze topped with crispy applewood bacon' },
    { name: 'Boston Cream', price: 3.5, description: 'Bavarian cream filling, dark chocolate ganache topping' },
    { name: 'Blueberry Cake', price: 3.25, description: 'Dense cake donut bursting with fresh blueberries' },
    { name: 'Cinnamon Sugar Twist', price: 2.75, description: 'Hand-twisted and tossed in cinnamon sugar' },
    { name: 'Strawberry Frosted', price: 3.0, description: 'Vanilla donut with strawberry glaze and rainbow sprinkles' },
    { name: 'Chocolate Old Fashioned', price: 3.25, description: 'Sour cream donut with rich chocolate glaze' },
    { name: 'Lemon Poppy Seed', price: 3.5, description: 'Bright lemon glaze with poppy seed crunch' },
    { name: 'Dulce de Leche', price: 3.75, description: 'Caramel cream filled, drizzled with dulce de leche' },
    { name: 'PB & J', price: 3.75, description: 'Peanut butter glaze with raspberry jam filling' }
  ],
  donutHoles: {
    flavors: 'Glazed, Chocolate, or Cinnamon Sugar',
    note: 'Mix and match flavors!',
    prices: [
      { size: 'Half Dozen', price: 4.5 },
      { size: 'Dozen', price: 7.99 }
    ]
  },
  coffee: {
    note: 'Locally roasted beans • Always fresh',
    sizes: ['SM', 'MD', 'LG'],
    sizeNames: ['Small', 'Medium', 'Large'],
    items: [
      { name: 'Drip Coffee', description: 'House blend or single origin', prices: [2.25, 2.75, 3.25] },
      { name: 'Cold Brew', description: 'Slow-steeped 18 hours, smooth and bold', prices: [3.5, 4.0, 4.5] },
      { name: 'Espresso', description: 'Double shot pulled to order', prices: [3.0, null, null] },
      { name: 'Americano', description: 'Espresso and hot water, classic and clean', prices: [3.25, 3.75, 4.25] },
      { name: 'Latte', description: 'Espresso with steamed milk, choice of milk', prices: [4.25, 4.75, 5.25] },
      { name: 'Cappuccino', description: 'Equal parts espresso, steamed milk, foam', prices: [4.25, 4.75, 5.25] },
      { name: 'Mocha', description: 'Espresso, chocolate, steamed milk, whipped cream', prices: [4.75, 5.25, 5.75] },
      { name: 'Vanilla Chai Latte', description: 'Spiced chai with vanilla and steamed milk', prices: [4.5, 5.0, 5.5] }
    ],
    addOns: [
      { name: 'Extra shot', price: 0.75 },
      { name: 'Flavored syrup', price: 0.5 },
      { name: 'Oat / Almond / Soy milk', price: 0.6 },
      { name: 'Whipped cream', price: 0.5 },
      { name: 'Cold foam', price: 0.75 }
    ]
  },
  otherDrinks: [
    { name: 'Fresh Squeezed OJ', price: 3.5 },
    { name: 'Hot Chocolate', price: 3.75 },
    { name: 'Iced Tea (Sweet / Unsweet)', price: 2.5 },
    { name: 'Lemonade', price: 2.75 },
    { name: 'Milk (Whole, Chocolate, Strawberry)', price: 2.0 },
    { name: 'Apple Cider (Seasonal)', price: 3.5 }
  ],
  breakfast: [
    { name: 'Egg & Cheese Croissant', price: 5.5 },
    { name: 'Bacon Breakfast Sandwich', price: 6.25 },
    { name: 'Avocado Toast', price: 5.75 },
    { name: 'Yogurt Parfait', price: 4.5 }
  ]
};
