const express = require('express');
const router = express.Router();

const categoryController = require('../controllers/category.controller');
const authenticate = require('../middleware/auth.middleware');

router.get('/', authenticate, categoryController.getCategories);
router.post('/', authenticate, categoryController.createCategory);
router.put('/:id', authenticate, categoryController.updateCategory);
router.delete('/:id', authenticate, categoryController.deleteCategory);

module.exports = router;
