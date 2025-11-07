// src/services/transactionService.js
import axios from 'axios';

// Load environment variables - use full URLs (no proxy)
const TRANSACTION_API_URL = process.env.REACT_APP_TRANSACTION_API_URL || 'http://localhost:8084/bank';

// Enable debug mode
const DEBUG_MODE = process.env.REACT_APP_DEBUG_MODE === 'true' || true;

/**
 * Log request details in curl format
 */
const logRequest = (method, url, headers, data = null) => {
    if (!DEBUG_MODE) return;

    console.group(`🚀 API Request: ${method} ${url}`);
    console.log('📍 URL:', url);
    console.log('🔧 Method:', method);
    console.log('📋 Headers:', headers);
    
    if (data) {
        console.log('📦 Request Body:', JSON.stringify(data, null, 2));
    }

    // Generate curl command
    let curlCommand = `curl --location '${url}'`;
    
    Object.keys(headers).forEach(key => {
        curlCommand += ` \\\n--header '${key}: ${headers[key]}'`;
    });
    
    if (data) {
        curlCommand += ` \\\n--data '${JSON.stringify(data)}'`;
    }
    
    console.log('💻 Equivalent cURL command:');
    console.log(curlCommand);
    console.groupEnd();
};

/**
 * Log response details
 */
const logResponse = (method, url, status, data, duration) => {
    if (!DEBUG_MODE) return;

    console.group(`✅ API Response: ${method} ${url}`);
    console.log('📍 URL:', url);
    console.log('📊 Status:', status);
    console.log('⏱️ Duration:', duration, 'ms');
    console.log('📦 Response Data:', JSON.stringify(data, null, 2));
    console.groupEnd();
};

/**
 * Log error details
 */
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

/**
 * Get transactions by account ID with optional date filters
 * @param {string} accountId - The account ID
 * @param {Object} params - Optional query parameters (forDate, fromDate, tillDate)
 * @returns {Promise} Transaction data or error
 */
export const getTransactionsByAccountId = async (accountId, params = {}) => {
    let url = `${TRANSACTION_API_URL}/transaction/account/${accountId}`;
    const method = 'GET';
    const headers = { 
        'Accept': 'application/json',
        'Content-Type': 'application/json'
    };
    const startTime = Date.now();

    // Build query parameters
    const queryParams = new URLSearchParams();
    if (params.forDate) {
        queryParams.append('forDate', params.forDate);
    } else if (params.fromDate && params.tillDate) {
        queryParams.append('fromDate', params.fromDate);
        queryParams.append('tillDate', params.tillDate);
    }

    if (queryParams.toString()) {
        url += `?${queryParams.toString()}`;
    }

    // Log request
    logRequest(method, url, headers);

    try {
        const response = await axios.get(url, { 
            headers,
            withCredentials: true
        });
        const duration = Date.now() - startTime;
        
        // Log successful response
        logResponse(method, url, response.status, response.data, duration);
        
        if (response.status >= 200 && response.status < 300) {
            return response.data;
        } else {
            throw new Error('Failed to fetch transactions');
        }
    } catch (error) {
        const duration = Date.now() - startTime;
        
        // Log error
        logError(method, url, error, duration);

        if (error.response) {
            const status = error.response.status;
            const message = error.response.data?.message || error.response.data?.error;
            
            if (status === 404) {
                throw new Error('No transactions found for this account');
            } else if (status === 400) {
                throw new Error(message || 'Invalid account ID or date parameters');
            } else if (status === 500) {
                throw new Error(message || 'Server error. Please try again later');
            } else {
                throw new Error(message || 'Failed to fetch transactions');
            }
        } else if (error.request) {
            throw new Error('Network error. Please check your connection and ensure transaction service is running on port 8084.');
        } else {
            throw new Error('Failed to fetch transactions');
        }
    }
};

/**
 * Perform fund transfer
 * @param {Object} transferData - Transfer details
 * @returns {Promise} Transfer response or error
 */
export const performTransfer = async (transferData) => {
    const url = `${TRANSACTION_API_URL}/transaction`;
    const method = 'POST';
    const headers = { 
        'Content-Type': 'application/json'
    };
    const startTime = Date.now();

    // Log request
    logRequest(method, url, headers, transferData);

    try {
        const response = await axios.post(url, transferData, { 
            headers,
            withCredentials: true
        });
        const duration = Date.now() - startTime;
        
        // Log successful response
        logResponse(method, url, response.status, response.data, duration);
        
        if (response.status >= 200 && response.status < 300) {
            return response.data;
        } else {
            throw new Error('Failed to perform transfer');
        }
    } catch (error) {
        const duration = Date.now() - startTime;
        
        // Log error
        logError(method, url, error, duration);

        if (error.response) {
            const status = error.response.status;
            const message = error.response.data?.message || error.response.data?.error;
            
            if (status === 400) {
                throw new Error(message || 'Invalid transfer data');
            } else if (status === 404) {
                throw new Error(message || 'Account not found');
            } else if (status === 500) {
                throw new Error(message || 'Server error. Please try again later');
            } else {
                throw new Error(message || 'Failed to perform transfer');
            }
        } else if (error.request) {
            throw new Error('Network error. Please check your connection and ensure transaction service is running on port 8084.');
        } else {
            throw new Error('Failed to perform transfer');
        }
    }
};
