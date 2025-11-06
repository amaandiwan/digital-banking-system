// customerService.js
import axios from 'axios';

// Load environment variables - use full URLs now (no proxy)
const CUSTOMER_API_URL = process.env.REACT_APP_CUSTOMER_API_URL || 'http://localhost:8081/bank';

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
 * Fetch customer details by customerId
 * @param {string} customerId - The customer ID
 * @returns {Promise} Customer data or error
 */
export const getCustomerById = async (customerId) => {
    const url = `${CUSTOMER_API_URL}/customer/${customerId}`;
    const method = 'GET';
    const headers = { 
        'Content-Type': 'application/json'
    };
    const startTime = Date.now();

    // Log request
    logRequest(method, url, headers);

    try {
        const response = await axios.get(url, { 
            headers,
            withCredentials: true // Enable cookies/credentials
        });
        const duration = Date.now() - startTime;
        
        // Log successful response
        logResponse(method, url, response.status, response.data, duration);
        
        // Check if response is successful (status 200-299)
        if (response.status >= 200 && response.status < 300) {
            return response.data;
        } else {
            throw new Error('Failed to fetch customer details');
        }
    } catch (error) {
        const duration = Date.now() - startTime;
        
        // Log error
        logError(method, url, error, duration);

        if (error.response) {
            // Server responded with error status
            const status = error.response.status;
            const message = error.response.data?.message || error.response.data?.error;
            
            if (status === 404) {
                throw new Error('Customer ID not found');
            } else if (status === 400) {
                throw new Error(message || 'Invalid Customer ID');
            } else if (status === 500) {
                throw new Error(message || 'Server error. Please try again later');
            } else {
                throw new Error(message || 'Failed to fetch customer details');
            }
        } else if (error.request) {
            // Request made but no response received
            throw new Error('Network error. Please check your connection and ensure backend is running on port 8081.');
        } else {
            // Something else happened
            throw new Error('Failed to fetch customer details');
        }
    }
};

/**
 * Create a new customer account
 * @param {Object} customerData - Customer registration data
 * @returns {Promise} Created customer data or error
 */
export const createCustomer = async (customerData) => {
    const url = `${CUSTOMER_API_URL}/customer`;
    const method = 'POST';
    const headers = { 
        'Content-Type': 'application/json'
    };
    const startTime = Date.now();

    // Log request
    logRequest(method, url, headers, customerData);

    try {
        const response = await axios.post(url, customerData, { 
            headers,
            withCredentials: true
        });
        const duration = Date.now() - startTime;
        
        // Log successful response
        logResponse(method, url, response.status, response.data, duration);
        
        if (response.status >= 200 && response.status < 300) {
            return response.data;
        } else {
            throw new Error('Failed to create customer account');
        }
    } catch (error) {
        const duration = Date.now() - startTime;
        
        // Log error
        logError(method, url, error, duration);

        if (error.response) {
            const status = error.response.status;
            const message = error.response.data?.message || error.response.data?.error;
            
            if (status === 400) {
                throw new Error(message || 'Invalid customer data');
            } else if (status === 409) {
                throw new Error(message || 'Customer already exists');
            } else if (status === 500) {
                throw new Error(message || 'Server error. Please try again later');
            } else {
                throw new Error(message || 'Failed to create customer account');
            }
        } else if (error.request) {
            throw new Error('Network error. Please check your connection and ensure backend is running on port 8081.');
        } else {
            throw new Error('Failed to create customer account');
        }
    }
};

/**
 * Update customer by ID
 * @param {string} customerId - The customer ID
 * @param {Object} customerData - Complete customer data object
 * @returns {Promise} Updated customer data or error
 */
export const updateCustomer = async (customerId, customerData) => {
    const url = `${CUSTOMER_API_URL}/customer/${customerId}`;
    const method = 'PUT';
    const headers = { 
        'Content-Type': 'application/json'
    };
    const startTime = Date.now();

    // Log request
    logRequest(method, url, headers, customerData);

    try {
        const response = await axios.put(url, customerData, { 
            headers,
            withCredentials: true
        });
        const duration = Date.now() - startTime;
        
        // Log successful response
        logResponse(method, url, response.status, response.data, duration);
        
        if (response.status >= 200 && response.status < 300) {
            return response.data;
        } else {
            throw new Error('Failed to update customer');
        }
    } catch (error) {
        const duration = Date.now() - startTime;
        
        // Log error
        logError(method, url, error, duration);

        if (error.response) {
            const status = error.response.status;
            const message = error.response.data?.message || error.response.data?.error;
            
            if (status === 404) {
                throw new Error('Customer not found');
            } else if (status === 400) {
                throw new Error(message || 'Invalid customer data');
            } else if (status === 500) {
                throw new Error(message || 'Server error. Please try again later');
            } else {
                throw new Error(message || 'Failed to update customer');
            }
        } else if (error.request) {
            throw new Error('Network error. Please check your connection and ensure customer service is running on port 8081.');
        } else {
            throw new Error('Failed to update customer');
        }
    }
};
