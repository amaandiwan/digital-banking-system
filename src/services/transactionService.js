import axios from 'axios';

const TRANSACTION_API_URL = process.env.REACT_APP_TRANSACTION_API_URL || 'http://localhost:8084/bank';

const DEBUG_MODE = true;

const logRequest = (method, url, headers, data = null) => {
  if (!DEBUG_MODE) return;

  console.group(`🚀 API Request: ${method} ${url}`);
  console.log('📍 URL:', url);
  console.log('🔧 Method:', method);
  console.log('📋 Headers:', headers);

  if (data) {
    console.log('📦 Request Body:', JSON.stringify(data, null, 2));
  }

  let curlCommand = `curl --location '${url}'`;

  Object.keys(headers).forEach((key) => {
    curlCommand += ` \\\n--header '${key}: ${headers[key]}'`;
  });

  if (data) {
    curlCommand += ` \\\n--data '${JSON.stringify(data)}'`;
  }
  console.log('💻 Equivalent cURL command:');
  console.log(curlCommand);
  console.groupEnd();
};

const logResponse = (method, url, status, data, duration) => {
  if (!DEBUG_MODE) return;

  console.group(`✅ API Response: ${method} ${url}`);
  console.log('📍 URL:', url);
  console.log('📊 Status:', status);
  console.log('⏱️ Duration:', duration, 'ms');
  console.log('📦 Response Data:', JSON.stringify(data, null, 2));
  console.groupEnd();
};

const logError = (method, url, error, duration) => {
  if (!DEBUG_MODE) return;

  console.group(`❌ API Error: ${method} ${url}`);
  console.log('📍 URL:', url);
  console.log('⏱️ Duration:', duration, 'ms');

  if (error.response) {
    console.log('📊 Status:', error.response.status);
    console.log('📦 Error Response:', JSON.stringify(error.response.data, null, 2));
    console.log('📋 Response Headers:', error.response.headers);
  } else if (error.request) {
    console.log('🔴 No response received from server');
    console.log('📦 Request Details:', error.request);
  } else {
    console.log('🔴 Error:', error.message);
  }
  console.groupEnd();
};

export const getTransactionsFromAccountId = async (accountId) => {
  const url = `${TRANSACTION_API_URL}/transaction/account/${accountId}`;
  const method = 'GET';
  const headers = {
    'Content-Type': 'application/json',
  };
  const startTime = Date.now();

  logRequest(method, url, headers);

  try {
    const response = await axios.get(url, { headers, withCredentials: true });
    const duration = Date.now() - startTime;

    logResponse(method, url, response.status, response.data, duration);

    if (response.status >= 200 && response.status < 300) {
      return response.data;
    } else {
      throw new Error('Failed to fetch transactions for account');
    }
  } catch (error) {
    const duration = Date.now() - startTime;

    logError(method, url, error, duration);

    if (error.response && error.response.status === 404) {
      // No transactions found - return empty array
      return { transactions: [] };
    }

    let msg = 'Failed to fetch transactions for account';
    if (error.response?.data?.error) msg += ': ' + error.response.data.error;
    throw new Error(msg);
  }
};

export const fetchTransactions = async (accountId, filterType, options) => {
  let url = '';
  let params = {};

  const today = new Date();
  const todayStr = today.toISOString().slice(0, 10);
  const todayDateTime = today.toISOString().slice(0, 19);

  if (filterType === 'predefined') {
    let fromDate = new Date(today);
    switch (options.predefinedDuration) {
      case 'last7':
        fromDate.setDate(fromDate.getDate() - 7);
        break;
      case 'lastMonth':
        fromDate.setMonth(fromDate.getMonth() - 1);
        break;
      case 'last3':
        fromDate.setMonth(fromDate.getMonth() - 3);
        break;
      case 'last6':
        fromDate.setMonth(fromDate.getMonth() - 6);
        break;
      case 'last9':
        fromDate.setMonth(fromDate.getMonth() - 9);
        break;
      case 'last12':
        fromDate.setFullYear(fromDate.getFullYear() - 1);
        break;
      default:
        fromDate = today;
    }
    url = `/transaction/account/${accountId}/daterange`;
    params = {
      fromDate: fromDate.toISOString().slice(0, 10),
      tillDate: todayDateTime,
    };
  } else if (filterType === 'customDate') {
    url = `/transaction/account/${accountId}/date`;
    params = { date: options.customDate || todayStr };
  } else if (filterType === 'customDuration') {
    url = `/transaction/account/${accountId}/daterange`;
    params = {
      fromDate: options.customFromDate || todayStr,
      tillDate: options.customToDate ? options.customToDate + 'T23:59:59' : todayDateTime,
    };
  }

  const fullUrl = TRANSACTION_API_URL + url;
  const method = 'GET';
  const headers = { 'Content-Type': 'application/json' };
  const startTime = Date.now();
  
  logRequest(method, fullUrl, headers, null);

  try {
    const response = await axios.get(fullUrl, { params, withCredentials: true });
    const duration = Date.now() - startTime;
    logResponse(method, fullUrl, response.status, response.data, duration);

    if (response.status >= 200 && response.status < 300) {
      return response.data;
    } else {
      throw new Error('Failed to fetch transactions');
    }
  } catch (error) {
    const duration = Date.now() - startTime;
    logError(method, fullUrl, error, duration);

    if (error.response && error.response.status === 404) {
      return { transactions: [] };
    }
    let msg = 'Failed to fetch transactions';
    if (error.response?.data?.error) msg += ': ' + error.response.data.error;
    throw new Error(msg);
  }
};
