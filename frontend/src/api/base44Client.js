const API_BASE_URL = 'http://localhost:8000';
const DEMO_USER_ID = 'demo_user'; // Hardcoded for demo purposes
const DEMO_AUTH_TOKEN = 'demo-token'; // Hardcoded for demo purposes

let currentAuthToken = localStorage.getItem('access_token') || null;
let currentUserId = localStorage.getItem('user_id') || null;

const base44 = {
    auth: {
        isAuthenticated: async () => {
            return !!currentAuthToken;
        },
        me: async () => {
            if (currentUserId) {
                // In a real app, fetch user details from an /me endpoint using currentAuthToken
                return { user_id: currentUserId, email: 'demo@example.com', full_name: 'Demo User' };
            }
            return null;
        },
        login: async (email, password) => {
            const response = await fetch(`${API_BASE_URL}/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });
            const data = await handleResponse(response);
            if (data.access_token) {
                currentAuthToken = data.access_token;
                currentUserId = data.user_id;
                localStorage.setItem('access_token', currentAuthToken);
                localStorage.setItem('user_id', currentUserId);
            }
            return data;
        },
        logout: () => {
            currentAuthToken = null;
            currentUserId = null;
            localStorage.removeItem('access_token');
            localStorage.removeItem('user_id');
            console.log('Logged out');
            // Optionally redirect to login page
            // window.location.href = '/'; 
        },
        redirectToLogin: (path) => {
            console.log(`Redirecting to login for path: ${path}`);
            alert('Please login first.');
            // window.location.href = '/login'; 
        }
    },

    entities: {
        Meeting: {
            list: async (sort = '') => {
                const response = await fetch(`${API_BASE_URL}/users/${DEMO_USER_ID}/meetings`, {
                    headers: getAuthHeaders()
                });
                const data = await handleResponse(response);
                // The backend currently returns {meetings: [...], count: N}
                return data.meetings;
            },
            filter: async (query) => {
                const meetingId = query.id;
                const response = await fetch(`${API_BASE_URL}/meetings/${meetingId}`, {
                    headers: getAuthHeaders()
                });
                const data = await handleResponse(response);
                // The backend currently returns {success: true, meeting: {}}
                return [data.meeting]; // Frontend expects an array
            },
            create: async (meetingData) => {
                console.log('🔧 API CALL: Creating meeting');
                console.log('📤 Meeting Data:', JSON.stringify(meetingData, null, 2));
                console.log('🌐 Endpoint:', `${API_BASE_URL}/meetings`);
                
                try {
                    const response = await fetch(`${API_BASE_URL}/meetings`, {
                        method: 'POST',
                        headers: getAuthHeaders(),
                        body: JSON.stringify(meetingData)
                    });
                    
                    console.log('📡 Response status:', response.status);
                    console.log('📡 Response headers:', Object.fromEntries(response.headers.entries()));
                    
                    const result = await handleResponse(response);
                    console.log('✅ Meeting created successfully:', JSON.stringify(result, null, 2));
                    
                    // Simple backend returns meeting object with success field
                    if (result.success === false) {
                        throw new Error(result.detail || result.reason || 'Failed to create meeting');
                    }
                    
                    return result;
                } catch (error) {
                    console.error('❌ Meeting creation API error:', error);
                    throw error;
                }
            },
            update: async (id, data) => {
                const response = await fetch(`${API_BASE_URL}/meetings/${id}`, {
                    method: 'PUT',
                    headers: getAuthHeaders(),
                    body: JSON.stringify(data)
                });
                return handleResponse(response);
            },
            delete: async (id) => {
                const response = await fetch(`${API_BASE_URL}/meetings/${id}`, {
                    method: 'DELETE',
                    headers: getAuthHeaders()
                });
                return handleResponse(response);
            },
        },
        Member: {
            list: async (sort = '') => {
                console.log('🔧 API CALL: Listing members');
                try {
                    const response = await fetch(`${API_BASE_URL}/members`, {
                        headers: getAuthHeaders()
                    });
                    const result = await handleResponse(response);
                    console.log('✅ Members listed successfully:', result);
                    // Simple backend returns array directly, not wrapped in object
                    return Array.isArray(result) ? result : [];
                } catch (error) {
                    console.error('❌ Members list API error:', error);
                    // Return empty array on error to prevent frontend crash
                    return [];
                }
            },
            create: async (memberData) => {
                console.log('🔧 API CALL: Creating member');
                console.log('📤 Member Data:', JSON.stringify(memberData, null, 2));
                try {
                    const response = await fetch(`${API_BASE_URL}/members`, {
                        method: 'POST',
                        headers: getAuthHeaders(),
                        body: JSON.stringify(memberData)
                    });
                    const result = await handleResponse(response);
                    console.log('✅ Member created successfully:', result);
                    
                    // Simple backend returns member object with success field
                    if (result.success === false) {
                        throw new Error(result.detail || 'Failed to create member');
                    }
                    
                    return result;
                } catch (error) {
                    console.error('❌ Member creation API error:', error);
                    throw error;
                }
            },
            update: async (id, memberData) => {
                console.log('🔧 API CALL: Updating member');
                console.log('📤 Member ID:', id);
                console.log('📤 Update Data:', JSON.stringify(memberData, null, 2));
                try {
                    const response = await fetch(`${API_BASE_URL}/members/${id}`, {
                        method: 'PUT',
                        headers: getAuthHeaders(),
                        body: JSON.stringify(memberData)
                    });
                    const result = await handleResponse(response);
                    console.log('✅ Member updated successfully:', result);
                    
                    // Simple backend returns member object with success field
                    if (result.success === false) {
                        throw new Error(result.detail || 'Failed to update member');
                    }
                    
                    return result;
                } catch (error) {
                    console.error('❌ Member update API error:', error);
                    throw error;
                }
            },
            delete: async (id) => {
                console.log('🔧 API CALL: Deleting member');
                console.log('📤 Member ID:', id);
                try {
                    const response = await fetch(`${API_BASE_URL}/members/${id}`, {
                        method: 'DELETE',
                        headers: getAuthHeaders()
                    });
                    const result = await handleResponse(response);
                    console.log('✅ Member deleted successfully:', result);
                    return result;
                } catch (error) {
                    console.error('❌ Member deletion API error:', error);
                    throw error;
                }
            },
        },
    },

    // Negotiation endpoints
    negotiation: {
        start: async (meetingId) => {
            console.log('🔧 API CALL: Starting negotiation');
            console.log('📤 Meeting ID:', meetingId);
            console.log('🌐 Endpoint:', `${API_BASE_URL}/negotiation/start`);
            
            try {
                const response = await fetch(`${API_BASE_URL}/negotiation/start`, {
                    method: 'POST',
                    headers: getAuthHeaders(),
                    body: JSON.stringify({ meeting_id: meetingId })
                });
                
                console.log('📡 Negotiation response status:', response.status);
                
                const result = await handleResponse(response);
                console.log('✅ Negotiation started successfully:', JSON.stringify(result, null, 2));
                
                // Simple backend returns negotiation object with success field
                if (result.success === false) {
                    throw new Error(result.reason || result.detail || 'Failed to start negotiation');
                }
                
                return result;
            } catch (error) {
                console.error('❌ Negotiation start API error:', error);
                throw error;
            }
        },
        
        respond: async (meetingId, timePreferences, locationPreferences, additionalNotes = '') => {
            const response = await fetch(`${API_BASE_URL}/negotiation/respond`, {
                method: 'POST',
                headers: getAuthHeaders(),
                body: JSON.stringify({
                    meeting_id: meetingId,
                    time_preferences: timePreferences,
                    location_preferences: locationPreferences,
                    additional_notes: additionalNotes
                })
            });
            return handleResponse(response);
        },

        getStatus: async (meetingId) => {
            console.log('🔧 API CALL: Getting meeting and negotiation status');
            console.log('📤 Meeting ID:', meetingId);
            
            try {
                // Get meeting details
                const meetingResponse = await fetch(`${API_BASE_URL}/meetings/${meetingId}`, {
                    headers: getAuthHeaders()
                });
                
                let meetingData = null;
                if (meetingResponse.ok) {
                    meetingData = await handleResponse(meetingResponse);
                } else {
                    console.log('⚠️ Meeting not found or error:', meetingResponse.status);
                }
                
                // Get negotiation status
                const negotiationResponse = await fetch(`${API_BASE_URL}/negotiation/status/${meetingId}`, {
                    headers: getAuthHeaders()
                });
                
                let negotiationData = null;
                if (negotiationResponse.ok) {
                    const result = await handleResponse(negotiationResponse);
                    negotiationData = result.negotiation;
                } else {
                    console.log('⚠️ Negotiation not found or error:', negotiationResponse.status);
                }
                
                console.log('✅ Status retrieved successfully');
                console.log('📋 Meeting:', meetingData?.meeting);
                console.log('🤝 Negotiation:', negotiationData);
                
                return {
                    meeting: meetingData?.meeting || null,
                    negotiation: negotiationData
                };
            } catch (error) {
                console.error('❌ Get status API error:', error);
                return { meeting: null, negotiation: null };
            }
        }
    },
};

const getAuthHeaders = () => {
    const headers = { 'Content-Type': 'application/json' };
    if (currentAuthToken) {
        headers['Authorization'] = `Bearer ${currentAuthToken}`;
    }
    return headers;
};

const handleResponse = async (response) => {
    console.log('🔍 Processing API Response...');
    console.log('📡 Response Status:', response.status);
    console.log('📡 Response OK:', response.ok);
    console.log('📡 Response URL:', response.url);
    
    if (!response.ok) {
        console.log('❌ API Response indicates error');
        try {
            const errorData = await response.json();
            console.error('📡 Error Response Data:', JSON.stringify(errorData, null, 2));
            // Handle different error formats from simple backend
            throw new Error(errorData.detail || errorData.reason || errorData.error || 'Something went wrong');
        } catch (parseError) {
            console.error('❌ Failed to parse error response:', parseError);
            const errorText = await response.text();
            console.error('📡 Raw Error Response:', errorText);
            throw new Error(`HTTP ${response.status}: ${errorText || response.statusText}`);
        }
    }
    
    try {
        const data = await response.json();
        console.log('✅ API Response parsed successfully:', JSON.stringify(data, null, 2));
        return data;
    } catch (parseError) {
        console.error('❌ Failed to parse success response:', parseError);
        const text = await response.text();
        console.error('📡 Raw Response Text:', text);
        throw new Error('Invalid JSON response from server');
    }
};

// Connection test function
base44.testConnection = async () => {
    console.log('🔧 Testing connection to backend...');
    try {
        const response = await fetch(`${API_BASE_URL}/members`, {
            headers: getAuthHeaders()
        });
        
        if (response.ok) {
            console.log('✅ Backend connection successful!');
            return { success: true, message: 'Connected to backend' };
        } else {
            console.error('❌ Backend connection failed:', response.status);
            return { success: false, message: `HTTP ${response.status}` };
        }
    } catch (error) {
        console.error('❌ Backend connection error:', error);
        return { success: false, message: error.message };
    }
};



export { base44 };
