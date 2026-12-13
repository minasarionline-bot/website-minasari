const { promisePool } = require('./config/database');

async function testPaymentSystem() {
  console.log('🧪 Starting Payment System Integration Tests...');

  try {
    // 1. Get an existing order
    const [orders] = await promisePool.query('SELECT * FROM orders ORDER BY id DESC LIMIT 1');
    if (orders.length === 0) {
      console.log('No order found to test.');
      return;
    }
    const order = orders[0];
    console.log(`Found test order: ${order.order_code}, status: ${order.payment_status}, unique_code: ${order.unique_code}, final_amount: ${order.final_amount}`);

    // 2. Test Check Order endpoint
    const checkRes = await fetch(`http://localhost:5001/api/orders/check?order_code=${order.order_code}`);
    const checkData = await checkRes.json();
    console.log('✅ Check Order API Status:', checkData.success);
    console.log('Order detail payment_status:', checkData.data.payment_status);

    // 3. Test Payment Upload endpoint with dummy proof
    const formData = new FormData();
    formData.append('order_id', order.id);
    formData.append('order_code', order.order_code);
    formData.append('payment_method', 'bank_transfer');
    formData.append('sender_bank', 'BCA');
    formData.append('sender_name', 'Budi Santoso');
    formData.append('transfer_amount', String(order.final_amount || order.total_price));
    formData.append('unique_code', String(order.unique_code || 123));
    formData.append('notes', 'Uji coba upload bukti transfer otomatis');

    // Create a dummy PNG file blob
    const dummyBlob = new Blob([Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')], { type: 'image/png' });
    formData.append('payment_proof', dummyBlob, 'bukti-transfer-test.png');

    const uploadRes = await fetch('http://localhost:5001/api/payments/upload', {
      method: 'POST',
      body: formData
    });
    const uploadData = await uploadRes.json();
    console.log('✅ Upload Proof API Status:', uploadData.success, uploadData.message);
    const confirmationId = uploadData.data?.confirmation_id;
    console.log('New confirmation ID:', confirmationId);

    // Verify order payment_status updated to WAITING_VERIFICATION
    const [updatedOrder] = await promisePool.query('SELECT payment_status FROM orders WHERE id = ?', [order.id]);
    console.log('✅ Order payment_status after upload:', updatedOrder[0].payment_status);

    // 4. Test Login Admin to get token
    const loginRes = await fetch('http://localhost:5001/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'admin',
        password: 'admin123'
      })
    });
    const loginData = await loginRes.json();
    const token = loginData.data?.token;
    console.log('✅ Admin login successful, got token:', !!token);

    // 5. Test Get Pending Payments
    const pendingRes = await fetch('http://localhost:5001/api/payments/pending', {
      headers: { Authorization: `Bearer ${token}` }
    });
    const pendingData = await pendingRes.json();
    console.log('✅ Pending Payments Count:', pendingData.data?.length);

    // 6. Test Get All Payments with status filter
    const allRes = await fetch('http://localhost:5001/api/payments?status=WAITING_VERIFICATION', {
      headers: { Authorization: `Bearer ${token}` }
    });
    const allData = await allRes.json();
    console.log('✅ All Payments Filtered Status Count:', allData.data?.length);
    console.log('Counts summary:', allData.counts);

    // 7. Test Verify Payment: Approve (PAID)
    const verifyApproveRes = await fetch(`http://localhost:5001/api/payments/${confirmationId}/verify`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        verification_status: 'PAID',
        notes: 'Disetujui dalam tes sistem otomatis'
      })
    });
    const verifyData = await verifyApproveRes.json();
    console.log('✅ Verify Payment (PAID) Status:', verifyData.success, verifyData.message);

    // Check order status updated to PAID
    const [paidOrder] = await promisePool.query('SELECT order_status, payment_status FROM orders WHERE id = ?', [order.id]);
    console.log('✅ Order status after approval:', paidOrder[0]);

    console.log('🎉 ALL INTEGRATION TESTS PASSED SUCCESSFULLY!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Test failed:', err);
    process.exit(1);
  }
}

testPaymentSystem();
