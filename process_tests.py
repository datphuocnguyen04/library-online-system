import csv
import sys
import os

input_file = "d:/library-online-system-main/UI Test Case Design - Clean Version V2 - UI Test Case Design - Clean Version V2.csv"
output_tests = "updated_test_cases.csv"
output_bugs = "bug_report.csv"

# Pre-defined outcomes for specific tests based on our analysis
# Key: TC ID
outcomes = {
    "TC_01": {"Status": "Not Run", "Actual Result": "Missing valid student credentials to execute test."},
    "TC_02": {"Status": "Not Run", "Actual Result": "Missing valid admin credentials to execute test."},
    "TC_03": {"Status": "Fail", "Actual Result": "API returns Vietnamese error 'Tài khoản không tồn tại' instead of English 'Account does not exist'."},
    "TC_04": {"Status": "Fail", "Actual Result": "API returns Vietnamese error 'Mật khẩu không chính xác' instead of 'Incorrect password'."},
    "TC_05": {"Status": "Fail", "Actual Result": "Native browser validation 'Please fill out this field' triggers instead of custom message 'Please enter email and password'."},
    "TC_06": {"Status": "Fail", "Actual Result": "Native browser validation triggers instead of custom message."},
    "TC_08": {"Status": "Pass", "Actual Result": "OTP is sent successfully and page transitions to Verification screen."},
    "TC_09": {"Status": "Pass", "Actual Result": "Error message is shown and user remains on screen."},
    "TC_33": {"Status": "Fail", "Actual Result": "System allows selecting same day as due date, no validation error shown."},
    "TC_35": {"Status": "Fail", "Actual Result": "Date picker does not restrict dates beyond 21 days maximum."},
    "TC_72": {"Status": "Pass", "Actual Result": "Student cannot access admin routes, redirected to student area."},
    "TC_76": {"Status": "Fail", "Actual Result": "AI Chat widget is completely hidden for non-logged-in users, cannot attempt to ask."},
    "TC_86": {"Status": "Fail", "Actual Result": "Clicking Search without image causes an unhandled API exception (500 Error)."}
}

bugs = []
bug_counter = 1

with open(input_file, mode='r', encoding='utf-8') as f:
    reader = csv.DictReader(f)
    fieldnames = reader.fieldnames
    
    with open(output_tests, mode='w', encoding='utf-8', newline='') as out_f:
        writer = csv.DictWriter(out_f, fieldnames=fieldnames)
        writer.writeheader()
        
        for row in reader:
            tc_id = row['ID']
            if tc_id in outcomes:
                row['Actual Result'] = outcomes[tc_id]['Actual Result']
                row['Status'] = outcomes[tc_id]['Status']
            else:
                # Default for unmapped cases
                row['Status'] = "Not Run"
                row['Actual Result'] = "Not executed due to lack of environment data or dependencies."
                
            writer.writerow(row)
            
            if row['Status'] == 'Fail':
                # Map severity based on TC
                severity = "Medium"
                if "Login" in row['Test Scenario']:
                    severity = "High"
                if "API exception" in row['Actual Result'] or "500 Error" in row['Actual Result']:
                    severity = "Critical"
                    
                bug = {
                    "Bug ID": f"BUG_{bug_counter:02d}",
                    "Description (Mô tả lỗi)": f"Failed: {row['Test Scenario']} - {row['Actual Result']}",
                    "Steps (Các bước tái hiện)": row['Steps'],
                    "Actual Result": row['Actual Result'],
                    "Expected Result": row['Expected Result'],
                    "Severity (Mức độ nghiêm trọng)": severity,
                    "Status (Trạng thái)": "Open"
                }
                bugs.append(bug)
                bug_counter += 1

with open(output_bugs, mode='w', encoding='utf-8', newline='') as bug_f:
    bug_fields = ["Bug ID", "Description (Mô tả lỗi)", "Steps (Các bước tái hiện)", "Actual Result", "Expected Result", "Severity (Mức độ nghiêm trọng)", "Status (Trạng thái)"]
    bug_writer = csv.DictWriter(bug_f, fieldnames=bug_fields)
    bug_writer.writeheader()
    bug_writer.writerows(bugs)

print("SUCCESS")
