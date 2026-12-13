/**
 * Format number as Indonesian Rupiah
 */
export const formatCurrency = (amount) => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(amount);
};

/**
 * Format number with thousand separators
 */
export const formatNumber = (number) => {
  return new Intl.NumberFormat('id-ID').format(number);
};

/**
 * Format date to Indonesian format
 */
export const formatDate = (date, options = {}) => {
  if (!date) return '-';
  
  const defaultOptions = {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    ...options
  };
  
  return new Intl.DateTimeFormat('id-ID', defaultOptions).format(new Date(date));
};

/**
 * Format date and time
 */
export const formatDateTime = (date) => {
  if (!date) return '-';
  
  return new Intl.DateTimeFormat('id-ID', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(date));
};

/**
 * Format phone number
 */
export const formatPhone = (phone) => {
  if (!phone) return '-';
  
  // Remove non-numeric characters
  const cleaned = phone.replace(/\D/g, '');
  
  // Format as: 0812-3456-7890
  if (cleaned.length >= 10) {
    return cleaned.replace(/(\d{4})(\d{4})(\d{4})/, '$1-$2-$3');
  }
  
  return phone;
};

/**
 * Truncate text
 */
export const truncate = (text, maxLength = 100) => {
  if (!text) return '';
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
};

/**
 * Get status badge class
 */
export const getStatusBadgeClass = (status, type = 'order') => {
  const statusConfig = {
    order: {
      pending: 'badge-pending',
      waiting_delivery: 'badge-pending',
      confirmed: 'badge-info',
      rejected: 'badge-danger',
      cancelled: 'badge-gray',
      processing: 'badge-info',
      ready: 'badge-success',
      ready_pickup: 'badge-success',
      ready_delivery: 'badge-success',
      in_delivery: 'badge-info',
      received: 'badge-success',
      completed: 'badge-success'
    },
    payment: {
      WAITING_PAYMENT: 'badge-pending',
      WAITING_VERIFICATION: 'badge-info',
      PAID: 'badge-success',
      REJECTED: 'badge-danger',
      unpaid: 'badge-gray',
      pending_verify: 'badge-pending',
      paid: 'badge-success',
      rejected: 'badge-danger'
    }
  };

  return statusConfig[type]?.[status] || 'badge-gray';
};

/**
 * Get full image URL from relative or absolute path
 */
export const getImageUrl = (imagePath) => {
  if (!imagePath) return '';
  if (imagePath.startsWith('http://') || imagePath.startsWith('https://') || imagePath.startsWith('blob:') || imagePath.startsWith('data:')) {
    return imagePath;
  }
  const cleanPath = imagePath.startsWith('/') ? imagePath : `/${imagePath}`;
  const apiUrl = import.meta.env.VITE_API_URL;
  if (apiUrl && apiUrl.startsWith('http')) {
    const baseUrl = apiUrl.replace(/\/api\/?$/, '');
    return `${baseUrl}${cleanPath}`;
  }
  return cleanPath;
};
