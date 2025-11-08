import axios from 'axios';

const TRANSACTION_API_URL = process.env.REACT_APP_TRANSACTION_API_URL || 'http://localhost:8084/bank';

const logRequest = (method, url, headers, data = null) => {
  // Implement similar logging as verificationService if needed
};

const logResponse = (method, url, status, data, duration) => {
  // Similar logging for response
};

const logError = (method, url, error, duration) => {
  // Similar logging for errors
};

export const performTransfer = async (transferPayload) => {
  const url = `${TRANSACTION_API_URL}/transaction`;
  const method = 'POST';
  const headers = {
    'Content-Type': 'application/json',
  };
  const startTime = Date.now();

  logRequest(method, url, headers, transferPayload);

  try {
    const response = await axios.post(url, transferPayload, {
      headers,
      withCredentials: true,
    });
    const duration = Date.now() - startTime;
    logResponse(method, url, response.status, response.data, duration);

    if (response.status >= 200 && response.status < 300) {
      return response.data;
    } else {
      throw new Error('Transfer failed');
    }
  } catch (error) {
    const duration = Date.now() - startTime;
    logError(method, url, error, duration);

    if (error.response) {
      const message = error.response.data?.message || 'Transfer failed';
      throw new Error(message);
    } else if (error.request) {
      throw new Error('Network error. Please check connection and transaction service status.');
    } else {
      throw new Error('Transfer failed. Please try again.');
    }
  }
};
