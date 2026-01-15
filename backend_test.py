#!/usr/bin/env python3

import requests
import sys
import json
from datetime import datetime
import time

class HabitTrackerAPITester:
    def __init__(self, base_url="https://taskmaster-1360.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.token = None
        self.username = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED: {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details
        })

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        
        if headers:
            test_headers.update(headers)

        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=10)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers, timeout=10)

            success = response.status_code == expected_status
            
            if success:
                self.log_test(name, True)
                try:
                    return True, response.json()
                except:
                    return True, response.text
            else:
                self.log_test(name, False, f"Expected {expected_status}, got {response.status_code}. Response: {response.text}")
                return False, {}

        except Exception as e:
            self.log_test(name, False, f"Request failed: {str(e)}")
            return False, {}

    def test_user_registration(self):
        """Test user registration"""
        timestamp = int(time.time())
        self.username = f"testuser_{timestamp}"
        password = "TestPass123!"
        
        success, response = self.run_test(
            "User Registration",
            "POST",
            "auth/register",
            200,
            data={"username": self.username, "password": password}
        )
        
        if success and 'access_token' in response:
            self.token = response['access_token']
            return True
        return False

    def test_user_login(self):
        """Test user login with correct credentials"""
        success, response = self.run_test(
            "User Login (Valid Credentials)",
            "POST",
            "auth/login",
            200,
            data={"username": self.username, "password": "TestPass123!"}
        )
        
        if success and 'access_token' in response:
            self.token = response['access_token']
            return True
        return False

    def test_invalid_login(self):
        """Test login with invalid credentials"""
        success, response = self.run_test(
            "User Login (Invalid Credentials)",
            "POST",
            "auth/login",
            401,
            data={"username": "invalid_user", "password": "wrong_password"}
        )
        return success

    def test_create_habit(self):
        """Test creating a new habit"""
        habit_data = {
            "title": "Morning Exercise",
            "type": "Habit",
            "subject": "Health",
            "frequency": "Daily",
            "status": "Not Started",
            "progress": 0.0,
            "notes": "30 minutes of cardio exercise"
        }
        
        success, response = self.run_test(
            "Create Habit",
            "POST",
            "habits",
            200,
            data=habit_data
        )
        
        if success and 'id' in response:
            self.habit_id = response['id']
            return True
        return False

    def test_get_habits(self):
        """Test retrieving all habits"""
        success, response = self.run_test(
            "Get All Habits",
            "GET",
            "habits",
            200
        )
        
        if success and isinstance(response, list):
            return True
        return False

    def test_get_single_habit(self):
        """Test retrieving a single habit"""
        if not hasattr(self, 'habit_id'):
            self.log_test("Get Single Habit", False, "No habit ID available")
            return False
            
        success, response = self.run_test(
            "Get Single Habit",
            "GET",
            f"habits/{self.habit_id}",
            200
        )
        
        return success and 'id' in response

    def test_update_habit(self):
        """Test updating a habit"""
        if not hasattr(self, 'habit_id'):
            self.log_test("Update Habit", False, "No habit ID available")
            return False
            
        update_data = {
            "title": "Updated Morning Exercise",
            "status": "In Progress",
            "progress": 25.0
        }
        
        success, response = self.run_test(
            "Update Habit",
            "PUT",
            f"habits/{self.habit_id}",
            200,
            data=update_data
        )
        
        return success

    def test_habit_checkin(self):
        """Test habit check-in functionality"""
        if not hasattr(self, 'habit_id'):
            self.log_test("Habit Check-in", False, "No habit ID available")
            return False
            
        success, response = self.run_test(
            "Habit Check-in",
            "POST",
            f"habits/{self.habit_id}/checkin",
            200,
            data={"completed": True}
        )
        
        return success

    def test_dashboard_stats(self):
        """Test dashboard statistics"""
        success, response = self.run_test(
            "Dashboard Statistics",
            "GET",
            "dashboard/stats",
            200
        )
        
        if success:
            required_fields = ['today_tasks', 'total_habits', 'completed_today', 'completion_percentage', 'weekly_completion']
            for field in required_fields:
                if field not in response:
                    self.log_test("Dashboard Stats Structure", False, f"Missing field: {field}")
                    return False
            self.log_test("Dashboard Stats Structure", True)
            return True
        return False

    def test_delete_habit(self):
        """Test deleting a habit"""
        if not hasattr(self, 'habit_id'):
            self.log_test("Delete Habit", False, "No habit ID available")
            return False
            
        success, response = self.run_test(
            "Delete Habit",
            "DELETE",
            f"habits/{self.habit_id}",
            200
        )
        
        return success

    def test_unauthorized_access(self):
        """Test accessing protected endpoints without token"""
        # Temporarily remove token
        temp_token = self.token
        self.token = None
        
        success, response = self.run_test(
            "Unauthorized Access (No Token)",
            "GET",
            "habits",
            401
        )
        
        # Restore token
        self.token = temp_token
        return success

    def run_all_tests(self):
        """Run all API tests"""
        print("🚀 Starting Habit Tracker API Tests...")
        print(f"Testing against: {self.base_url}")
        print("=" * 50)

        # Authentication Tests
        print("\n📝 Authentication Tests:")
        if not self.test_user_registration():
            print("❌ Registration failed, stopping tests")
            return False

        if not self.test_user_login():
            print("❌ Login failed, stopping tests")
            return False

        self.test_invalid_login()
        self.test_unauthorized_access()

        # Habit Management Tests
        print("\n📋 Habit Management Tests:")
        if not self.test_create_habit():
            print("❌ Habit creation failed, stopping habit tests")
        else:
            self.test_get_habits()
            self.test_get_single_habit()
            self.test_update_habit()
            self.test_habit_checkin()
            self.test_delete_habit()

        # Dashboard Tests
        print("\n📊 Dashboard Tests:")
        self.test_dashboard_stats()

        # Print Results
        print("\n" + "=" * 50)
        print(f"📊 Test Results: {self.tests_passed}/{self.tests_run} tests passed")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
            return True
        else:
            print(f"⚠️  {self.tests_run - self.tests_passed} tests failed")
            return False

def main():
    tester = HabitTrackerAPITester()
    success = tester.run_all_tests()
    
    # Save detailed results
    results = {
        "timestamp": datetime.now().isoformat(),
        "total_tests": tester.tests_run,
        "passed_tests": tester.tests_passed,
        "success_rate": (tester.tests_passed / tester.tests_run * 100) if tester.tests_run > 0 else 0,
        "test_details": tester.test_results
    }
    
    with open('/app/backend_test_results.json', 'w') as f:
        json.dump(results, f, indent=2)
    
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())