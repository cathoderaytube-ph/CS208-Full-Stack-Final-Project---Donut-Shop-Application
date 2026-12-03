/**
 * Page routes. Each one renders a Pug template from /views.
 * `page` drives the active state in the navigation (aria-current="page").
 */

const express = require('express');
const menu = require('../data/menu')

const router = express.Router();

router.get('/', function (req, res) {
  res.render('index', {
    page: 'home',
    featured: menu.donuts.filter((d) => ['Classic Glazed', 'Maple Bacon Bar', 'Boston Cream'].includes(d.name))
  });
});

router.get('/menu', function (req, res) {
  res.render('menu', { title: 'Menu', page: 'menu', menu });
});

router.get('/about', function (req, res) {
  res.render('about', { title: 'Our Story', page: 'about' });
});

router.get('/comments', function (req, res) {
  res.render('comments', { title: 'Customer Comments', page: 'comments' });
});

module.exports = router;