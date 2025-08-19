const User = require('../models/User');
const axios = require('axios');

const EMPLOYEE_API_BASE_URL = 'http://hq-saturn/CAP/api/ERPApi';

const mapApiDataToUser = (apiData) => {
    return {
        serviceNo: apiData.EMPLOYEE_NUMBER,
        name: `${apiData.EMPLOYEE_TITLE} ${apiData.EMPLOYEE_FIRST_NAME} ${apiData.EMPLOYEE_SURNAME}`.trim(),
        designation: apiData.EMPLOYEE_DESIGNATION,
        section: apiData.EMPLOYEE_SECTION || apiData.EMPLOYEE_DIVISION,
        group: apiData.EMPLOYEE_GROUP_NAME,
        contactNo: apiData.EMPLOYEE_MOBILE_PHONE || apiData.EMPLOYEE_OFFICE_PHONE,
        email: apiData.EMPLOYEE_OFFICIAL_EMAIL,
        role: 'User', // Default role for API users
        branches: [] // Default empty branches
    };
};

const getEmployeeFromAPI = async (employeeNumber) => {
    try {
        const response = await axios.get(
            `${EMPLOYEE_API_BASE_URL}/GetEmployeeDetails`,

            {
                params: {
                    queryParameter: 'serviceNumber',
                    queryValue: employeeNumber
                },
                headers: {
                    clientId: 'TestingApp',
                    clientSecret: 'Fw4t#$THf4ff3rff3543v#22',
                    authenticationTypeId: '1'
                }
            }
        );

        if (response.data && response.data.dataBundle && response.data.dataBundle.length > 0) {
            return response.data.dataBundle[0];
        }
        return null;
    } catch (error) {
        console.error('Error fetching employee data from API:', error);
        return null;
    }
};

const getUserByServiceNo = async (req, res) => {
    try {
        const { serviceNo } = req.params;

        // First, try to find user in local database
        let user = await User.findOne({ serviceNo });

        if (user) {
            // User exists in local database - optionally sync with API data
            const employeeData = await getEmployeeFromAPI(serviceNo);

            if (employeeData) {
                const mappedData = mapApiDataToUser(employeeData);

                // Update user with latest API data
                user.name = mappedData.name;
                user.designation = mappedData.designation;
                user.section = mappedData.section;
                user.group = mappedData.group;
                user.contactNo = mappedData.contactNo;
                user.email = mappedData.email;

                await user.save();
            }

            // Return user data
            const userData = {
                serviceNo: user.serviceNo,
                name: user.name,
                designation: user.designation,
                section: user.section,
                group: user.group,
                contactNo: user.contactNo,
                role: user.role,
                email: user.email,
                branches: user.branches
            };
            return res.status(200).json(userData);
        }

        // User not found in local database - try to get from API
        console.log('User not found in local database, trying Employee API...');
        console.log(serviceNo);

        const employeeData = await getEmployeeFromAPI(serviceNo);
        console.log(employeeData);


        if (!employeeData) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Map API data to user format
        const mappedData = mapApiDataToUser(employeeData);

        // Return API data directly (don't create user in database)
        const userData = {
            serviceNo: mappedData.serviceNo,
            name: mappedData.name,
            designation: mappedData.designation,
            section: mappedData.section,
            group: mappedData.group,
            contactNo: mappedData.contactNo,
            role: mappedData.role,
            email: mappedData.email,
            branches: mappedData.branches
        };

        res.status(200).json(userData);

    } catch (error) {
        console.error('Error in getUserByServiceNo:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const getUserByRole = async (req, res) => {
    try {
        const { role } = req.params;
        const users = await User.findByRole(role);

        const usersData = users.map(user => ({
            serviceNo: user.serviceNo,
            name: user.name,
            designation: user.designation,
            section: user.section,
            group: user.group,
            contactNo: user.contactNo,
            role: user.role,
            email: user.email
        }));

        res.status(200).json(usersData);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const getUserByRoleAndBranch = async (req, res) => {
    try {
        const { branch } = req.params;
        const users = await User.find({
            role: 'Pleader',
            branches: { $in: [branch] }
        });

        const usersData = users.map(user => ({
            serviceNo: user.serviceNo,
            name: user.name,
            designation: user.designation,
            section: user.section,
            group: user.group,
            contactNo: user.contactNo,
            role: user.role,
            email: user.email
        }));

        res.status(200).json(usersData);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// const getUserByServiceNo = async (req, res) => {
//     try {
//         const user = await User.findOne({ serviceNo: req.params.serviceNo });
//         if (!user) {
//             return res.status(404).json({ message: 'User not found' });
//         }
//         // Return only necessary fields
//         const userData = {
//             serviceNo: user.serviceNo,
//             name: user.name,
//             designation: user.designation,
//             section: user.section,
//             group: user.group,
//             contactNo: user.contactNo,
//             role: user.role,
//             email: user.email,
//             branches: user.branches
//         };
//         res.status(200).json(userData);
//     } catch (error) {
//         res.status(500).json({ message: 'Server error', error: error.message });
//     }
// };

// const getUserByRole = async (req, res) => {
//     try {
//         const { role } = req.params;
//         const users = await User.findByRole(role);

//         const usersData = users.map(user => ({
//             serviceNo: user.serviceNo,
//             name: user.name,
//             designation: user.designation,
//             section: user.section,
//             group: user.group,
//             contactNo: user.contactNo,
//             role: user.role,
//             email: user.email
//         }));

//         res.status(200).json(usersData);
//     } catch (error) {
//         res.status(500).json({ message: 'Server error', error: error.message });
//     }
// };

// const getUserByRoleAndBranch = async (req, res) => {
//     try {
//         const { branch } = req.params;
//         const users = await User.find({ 
//             role: 'Pleader', 
//             branches: { $in: [branch] } 
//         });

//         const usersData = users.map(user => ({
//             serviceNo: user.serviceNo,
//             name: user.name,
//             designation: user.designation,
//             section: user.section,
//             group: user.group,
//             contactNo: user.contactNo,
//             role: user.role,
//             email: user.email
//         }));

//         res.status(200).json(usersData);
//     } catch (error) {
//         res.status(500).json({ message: 'Server error', error: error.message });
//     }
// };

const getSupervisorHierarchy = async (req, res) => {
    try {
        const { serviceNumber } = req.params;
        console.log('Fetching supervisor hierarchy for service number:', serviceNumber);

        const response = await axios.get(
            `${EMPLOYEE_API_BASE_URL}/GetSupervisorHierachy`,
            {
                params: {
                    serviceNumber: serviceNumber
                },
                headers: {
                    clientId: 'TestingApp',
                    clientSecret: 'Fw4t#$THf4ff3rff3543v#22',
                    authenticationTypeId: '1'
                }
            }
        );

        if (response.data && response.data.dataBundle) {
            // Map the response to include only necessary supervisor information
            const supervisors = response.data.dataBundle.map(supervisor => ({
                serviceNo: supervisor.EMPLOYEE_NUMBER,
                name: `${supervisor.EMPLOYEE_TITLE} ${supervisor.EMPLOYEE_FIRST_NAME} ${supervisor.EMPLOYEE_SURNAME}`,
                designation: supervisor.EMPLOYEE_DESIGNATION,
                section: supervisor.EMPLOYEE_SECTION,
                division: supervisor.EMPLOYEE_DIVISION,
                email: supervisor.EMPLOYEE_OFFICIAL_EMAIL,
                contactNo: supervisor.EMPLOYEE_MOBILE_PHONE || supervisor.EMPLOYEE_OFFICE_PHONE,
                salaryGrade: supervisor.EMPLOYEE_SALARY_GRADE
            }));

            return res.status(200).json(supervisors);
        }

        res.status(404).json({ message: 'No supervisors found' });
    } catch (error) {
        console.error('Error fetching supervisor hierarchy:', error);
        res.status(500).json({ message: 'Failed to fetch supervisor hierarchy' });
    }
};


module.exports = {
    getUserByServiceNo,
    getUserByRole,
    getUserByRoleAndBranch,
    getSupervisorHierarchy
};
