const { promisePool } = require('../config/database');

/**
 * Get sales report
 * GET /api/reports/sales
 */
const getSalesReport = async (req, res, next) => {
  try {
    const { start_date, end_date, group_by } = req.query;

    let query = `
      SELECT 
        DATE(o.created_at) as date,
        COUNT(o.id) as total_orders,
        SUM(CASE WHEN o.order_status NOT IN ('cancelled', 'rejected') THEN o.total_quantity ELSE 0 END) as total_fish,
        SUM(CASE WHEN o.order_status NOT IN ('cancelled', 'rejected') THEN o.total_price ELSE 0 END) as total_revenue,
        SUM(CASE WHEN o.payment_status IN ('paid', 'PAID') AND o.order_status NOT IN ('cancelled', 'rejected') THEN o.total_price ELSE 0 END) as paid_revenue,
        SUM(CASE WHEN o.order_status = 'completed' THEN 1 ELSE 0 END) as completed_orders
      FROM orders o
      WHERE 1=1
    `;
    const params = [];

    if (start_date) {
      query += ' AND DATE(o.created_at) >= ?';
      params.push(start_date);
    }

    if (end_date) {
      query += ' AND DATE(o.created_at) <= ?';
      params.push(end_date);
    }

    if (group_by === 'month') {
      query = query.replace('DATE(o.created_at) as date', 'DATE_FORMAT(o.created_at, "%Y-%m") as date');
      query += ' GROUP BY DATE_FORMAT(o.created_at, "%Y-%m")';
    } else if (group_by === 'year') {
      query = query.replace('DATE(o.created_at) as date', 'YEAR(o.created_at) as date');
      query += ' GROUP BY YEAR(o.created_at)';
    } else {
      query += ' GROUP BY DATE(o.created_at)';
    }

    query += ' ORDER BY date DESC';

    const [results] = await promisePool.query(query, params);

    res.json({
      success: true,
      data: results
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get product sales report
 * GET /api/reports/products
 */
const getProductSalesReport = async (req, res, next) => {
  try {
    const { start_date, end_date } = req.query;

    let query = `
      SELECT 
        p.id,
        p.name,
        p.type,
        p.size,
        p.price as current_price,
        COUNT(DISTINCT oi.order_id) as order_count,
        SUM(oi.quantity) as total_quantity_sold,
        SUM(oi.subtotal) as total_revenue
      FROM products p
      LEFT JOIN order_items oi ON p.id = oi.product_id
      LEFT JOIN orders o ON oi.order_id = o.id
      WHERE o.id IS NOT NULL AND o.order_status NOT IN ('cancelled', 'rejected')
    `;
    const params = [];

    if (start_date) {
      query += ' AND DATE(o.created_at) >= ?';
      params.push(start_date);
    }

    if (end_date) {
      query += ' AND DATE(o.created_at) <= ?';
      params.push(end_date);
    }

    query += ' GROUP BY p.id ORDER BY total_revenue DESC';

    const [results] = await promisePool.query(query, params);

    res.json({
      success: true,
      data: results
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get order details report (for export)
 * GET /api/reports/orders
 */
const getOrdersReport = async (req, res, next) => {
  try {
    const { start_date, end_date, status, payment_status } = req.query;

    let query = `
      SELECT 
        o.order_code,
        o.customer_name,
        o.customer_phone,
        o.customer_address,
        o.delivery_method,
        o.delivery_address,
        DATE_FORMAT(o.requested_date, '%Y-%m-%d') as requested_date,
        o.total_quantity,
        o.total_price,
        o.unique_code,
        o.final_amount,
        o.payment_method,
        o.order_status,
        o.payment_status,
        DATE_FORMAT(o.created_at, '%Y-%m-%d %H:%i:%s') as created_at,
        GROUP_CONCAT(CONCAT(oi.product_name, ' (', oi.quantity, ' ekor)') SEPARATOR '; ') as items_detail
      FROM orders o
      LEFT JOIN order_items oi ON o.id = oi.order_id
      WHERE 1=1
    `;
    const params = [];

    if (start_date) {
      query += ' AND DATE(o.created_at) >= ?';
      params.push(start_date);
    }

    if (end_date) {
      query += ' AND DATE(o.created_at) <= ?';
      params.push(end_date);
    }

    if (status) {
      query += ' AND o.order_status = ?';
      params.push(status);
    }

    if (payment_status) {
      query += ' AND o.payment_status = ?';
      params.push(payment_status);
    }

    query += ' GROUP BY o.id ORDER BY o.created_at DESC';

    const [results] = await promisePool.query(query, params);

    res.json({
      success: true,
      data: results
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get summary statistics
 * GET /api/reports/summary
 */
const getSummaryReport = async (req, res, next) => {
  try {
    const { start_date, end_date } = req.query;

    let dateFilter = '';
    const params = [];

    if (start_date || end_date) {
      dateFilter = ' WHERE 1=1';
      if (start_date) {
        dateFilter += ' AND DATE(created_at) >= ?';
        params.push(start_date);
      }
      if (end_date) {
        dateFilter += ' AND DATE(created_at) <= ?';
        params.push(end_date);
      }
    }

    // Total orders
    const [totalOrders] = await promisePool.query(
      `SELECT COUNT(*) as total FROM orders${dateFilter}`,
      params
    );

    // Orders by status
    const [ordersByStatus] = await promisePool.query(
      `SELECT order_status, COUNT(*) as count FROM orders${dateFilter} GROUP BY order_status`,
      params
    );

    // Orders by payment status
    const [ordersByPayment] = await promisePool.query(
      `SELECT payment_status, COUNT(*) as count FROM orders${dateFilter} GROUP BY payment_status`,
      params
    );

    // Revenue (mengecualikan pesanan yang dibatalkan / ditolak)
    const [revenue] = await promisePool.query(
      `SELECT 
         SUM(CASE WHEN order_status NOT IN ('cancelled', 'rejected') THEN total_price ELSE 0 END) as total_revenue,
         SUM(CASE WHEN payment_status IN ('paid', 'PAID') AND order_status NOT IN ('cancelled', 'rejected') THEN total_price ELSE 0 END) as paid_revenue,
         SUM(CASE WHEN order_status NOT IN ('cancelled', 'rejected') THEN total_quantity ELSE 0 END) as total_fish_sold
       FROM orders${dateFilter}`,
      params
    );

    // Top products (mengecualikan pesanan yang dibatalkan / ditolak)
    const topProductsWhere = dateFilter
      ? `${dateFilter.replace('created_at', 'o.created_at')} AND o.order_status NOT IN ('cancelled', 'rejected')`
      : ` WHERE o.order_status NOT IN ('cancelled', 'rejected')`;
    const [topProducts] = await promisePool.query(
      `SELECT 
         oi.product_name,
         SUM(oi.quantity) as total_quantity,
         COUNT(DISTINCT oi.order_id) as order_count
       FROM order_items oi
       INNER JOIN orders o ON oi.order_id = o.id
       ${topProductsWhere}
       GROUP BY oi.product_id
       ORDER BY total_quantity DESC
       LIMIT 10`,
      params
    );

    res.json({
      success: true,
      data: {
        period: {
          start_date: start_date || 'all',
          end_date: end_date || 'all'
        },
        total_orders: totalOrders[0].total,
        orders_by_status: ordersByStatus,
        orders_by_payment: ordersByPayment,
        revenue: {
          total: parseFloat(revenue[0].total_revenue || 0),
          paid: parseFloat(revenue[0].paid_revenue || 0),
          pending: parseFloat((revenue[0].total_revenue || 0) - (revenue[0].paid_revenue || 0))
        },
        total_fish_sold: parseInt(revenue[0].total_fish_sold || 0),
        top_products: topProducts
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getSalesReport,
  getProductSalesReport,
  getOrdersReport,
  getSummaryReport
};
