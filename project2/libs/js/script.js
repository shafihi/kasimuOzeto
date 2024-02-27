$(document).ready(function () {
    

  // PERSONNEL




  // Event listeners for tab buttons
    $("#personnelBtn").click(function () {
        refreshPersonnelTable();
    });


    // Function to refresh personnel table
    function refreshPersonnelTable() {
    
        $.ajax({
            url: "libs/php/getAll.php",
            type: "GET",
            dataType: "json",
            success: function (result) {
                // Sort data by last name
                result.data.sort((a, b) => (a.lastName > b.lastName) ? 1 : ((b.lastName > a.lastName) ? -1 : 0));
                populatePersonnelTable(result.data);

              

            },
            error: function (jqXHR, textStatus, errorThrown) {
                console.error("Error refreshing personnel table:", textStatus, errorThrown);
            
            }
        });
    };



    function populatePersonnelTable() {
        $("#searchInp").attr("placeholder", "search").val("");
        var table = $("#personnelTableBody");
        table.empty();
    
        // AJAX request to fetch personnel data from getAll.php
        $.ajax({
            url: "libs/php/getAll.php",
            type: "GET",
            dataType: "json",
            success: function(response) {
                if (response.status.code === "200") {
                    var personnelData = response.data;
                    if (personnelData.length > 0) {
                        // Generate rows HTML
                        var rowsHTML = personnelData.map(function(person) {
                            return `<tr data-id="${person.id}">
                                        <td class="align-middle">${person.lastName}, ${person.firstName}</td>
                                        <td class="align-middle">${person.department}</td>
                                        <td class="align-middle">${person.location}</td>
                                        <td class="align-middle">${person.email}</td>
                                        <td class="text-end align-middle">
                                            <button class="btn btn-primary btn-sm text-end" 
                                                    data-bs-toggle="modal" 
                                                    data-bs-target="#editPersonnelModal"
                                                    data-id="${person.id}">
                                                <i class="fa-solid fa-pencil fa-fw"></i>
                                            </button>
                                            <button class="btn btn-primary btn-sm deletePersonnelBtn"><i class="fa-solid fa-trash fa-fw"></i></button>
                                        </td>
                                    </tr>`;
                        }).join('');
    
                        // Append rows to the table
                        table.append(rowsHTML);
    
                        // Attach event listeners after adding elements to the DOM
                        attachEventListeners();
                    } else {
                        table.append('<tr><td colspan="5" class="align-middle">No personnel data available</td></tr>');
                    }
                } else {
                    console.error("Error fetching personnel data:", response.status.description);
                    table.append('<tr><td colspan="5" class="align-middle">Error fetching personnel data</td></tr>');
                }
            },
            error: function(jqXHR, textStatus, errorThrown) {
                console.error("Error fetching personnel data:", textStatus, errorThrown);
                table.append('<tr><td colspan="5" class="align-middle">Error fetching personnel data</td></tr>');
            }
        });
    }
    
    function attachEventListeners() {
        // Delete button click event listener
        $(".deletePersonnelBtn").off("click").on("click", function() {
            var personnelID = $(this).closest("tr").data("id");
            handleDelete(personnelID);
            console.log('personnelID: ' + personnelID);
        });
    
        // Edit personnel modal show event listener
        $("#editPersonnelModal").on("show.bs.modal", function(e) {
            // Unbind previously attached change event listeners
            $("#editPersonnelFirstName, #editPersonnelLastName, #editPersonnelJobTitle, #editPersonnelEmailAddress, #editPersonnelDepartment").off("input");

            // Attach change event listener to input fields
            $("#editPersonnelFirstName, #editPersonnelLastName, #editPersonnelJobTitle, #editPersonnelEmailAddress, #editPersonnelDepartment").on("input", function() {
                $(this).data("changed", true);
            });

            // Retrieve and populate personnel data
            var personnelID = $(e.relatedTarget).data("id");
            retrieveAndPopulatePersonnelData(personnelID);
        });
    
        // Edit personnel form submission event listener
        $("#editPersonnelForm").on("submit", function(e) {
            e.preventDefault();
            updatePersonnelRecord();
        });
    };
    
    function retrieveAndPopulatePersonnelData(personnelID) {
        $.ajax({
            url: "libs/php/getPersonnelByID.php",
            type: "GET",
            dataType: "json",
            data: { id: personnelID },
            success: function(result) {
                var personnel = result.data.personnel[0];
                if (personnel) {
                    $("#editPersonnelEmployeeID").val(personnel.id);
                    $("#editPersonnelFirstName").val(personnel.firstName);
                    $("#editPersonnelLastName").val(personnel.lastName);
                    $("#editPersonnelJobTitle").val(personnel.jobTitle);
                    $("#editPersonnelEmailAddress").val(personnel.email);
    
                    // Fetch departments and populate dropdown
                    fetchAndPopulateDepartments(personnel.departmentID);
                } else {
                    console.error("Error: Personnel data not found");
                }
            },
            error: function(jqXHR, textStatus, errorThrown) {
                console.error("Error retrieving personnel data:", textStatus, errorThrown);
            }
        });
    };
    
    function fetchAndPopulateDepartments(selectedDepartmentID) {
        $.ajax({
            url: "libs/php/getAllDepartments.php",
            type: "GET",
            dataType: "json",
            success: function(departmentResult) {
                var departments = departmentResult.data;
                var departmentDropdown = $("#editPersonnelDepartment");
                departmentDropdown.empty();
    
                // Sort departments alphabetically by name
                departments.sort((a, b) => a.name.localeCompare(b.name));
    
                departments.forEach(function(department) {
                    departmentDropdown.append($("<option>", { value: department.id, text: department.name }));
                });
                departmentDropdown.val(selectedDepartmentID);
            },
            error: function(jqXHR, textStatus, errorThrown) {
                console.error("Error fetching departments:", textStatus, errorThrown);
            }
        });
    };
    
    
    function updatePersonnelRecord() {
        var id = $("#editPersonnelEmployeeID").val();
        var firstName = $("#editPersonnelFirstName").val();
        var lastName = $("#editPersonnelLastName").val();
        var jobTitle = $("#editPersonnelJobTitle").val();
        var email = $("#editPersonnelEmailAddress").val();
        var departmentID = $("#editPersonnelDepartment").val();
    
        $.ajax({
            url: "libs/php/updatePersonnel.php",
            type: "POST",
            dataType: "json",
            data: {
                id: id,
                firstName: firstName,
                lastName: lastName,
                jobTitle: jobTitle,
                email: email,
                departmentID: departmentID
            },
            success: function(result) {
                if (result.status.code === 200) {
                    console.log("Personnel record updated successfully");
                    handleUpdateSuccess();
                } else {
                    console.error("Error updating personnel record:", result.status.message);
                }
            },
            error: function(jqXHR, textStatus, errorThrown) {
                console.error("Error updating personnel record:", textStatus, errorThrown);
            },
            complete: function() {
                resetChangesMadeFlag();
            }
        });
    };
    
    function handleUpdateSuccess() {
        var changesMade = $("#editPersonnelFirstName").data("changed") ||
                          $("#editPersonnelLastName").data("changed") ||
                          $("#editPersonnelJobTitle").data("changed") ||
                          $("#editPersonnelEmailAddress").data("changed") ||
                          $("#editPersonnelDepartment").data("changed");
    
        if (!changesMade) {
            Toastify({
                text: "No changes made",
                duration: 3000,
                gravity: "top",
                position: "center",
                backgroundColor: "linear-gradient(to right, #007bff, #00bfff)",
            }).showToast();
        } else {
            $("#editPersonnelModal").modal("hide");
            Toastify({
                text: "Account updated",
                duration: 3000,
                gravity: "top",
                position: "center",
                backgroundColor: "linear-gradient(to right, #00b09b, #96c93d)",
            }).showToast();
            refreshPersonnelTable();
        }
    };
    
    function resetChangesMadeFlag() {
        $("#editPersonnelFirstName").data("changed", false);
        $("#editPersonnelLastName").data("changed", false);
        $("#editPersonnelJobTitle").data("changed", false);
        $("#editPersonnelEmailAddress").data("changed", false);
        $("#editPersonnelDepartment").data("changed", false);
    };
    
 

    // Refresh personnel table on page load
    refreshPersonnelTable();



    function handleDelete(id) {
        // Make AJAX call to retrieve personnel information by ID
        $.ajax({
            url: "libs/php/getAll.php",
            type: "GET",
            dataType: "json",
            data: { id: id },
            success: function(response) {
                if (response.status.code === "200") {
                    // Find the personnel data corresponding to the given ID
                    var personnel = response.data.find(function(item) {
                        return item.id === id.toString(); // Ensure ID is treated as string
                    });
                    
                    if (personnel) {
                        // Retrieve first name and last name from the personnel data
                        var firstName = personnel.firstName;
                        var lastName = personnel.lastName;
                        
                        // Construct the full name of the personnel with bold formatting
                        var fullName = "<strong>" + firstName + " " + lastName + "</strong>";
                        
                        // Show confirmation modal with dynamic message including bold name
                        $('#confirmationModal .modal-body').html("Are you sure you want to delete the entry for " + fullName + "?");
    
                        // Show confirmation modal
                        $('#confirmationModal').modal('show');
    
                        // Event listener for delete button click
                        $('#confirmDeleteBtn').off('click').on('click', function() {
                            // Call deletePersonnel function if user confirms
                            deletePersonnel(id, firstName, lastName);
    
                            // Hide modal after delete
                            $('#confirmationModal').modal('hide');
    
                            // Remove event listener to prevent memory leaks
                            $('#confirmDeleteBtn').off('click');
                        });
                    } else {
                        console.error("Personnel not found with ID:", id);
                    }
                } else {
                    console.error("Error fetching personnel data:", response.status.description);
                }
            },
            error: function(jqXHR, textStatus, errorThrown) {
                console.error("Error fetching personnel data:", textStatus, errorThrown);
            }
        });
    };
    

    // Function to delete personnel
    function deletePersonnel(id, firstName, lastName, email) {
        $.ajax({
            url: "libs/php/deletePersonnel.php",
            type: "GET",
            dataType: "json",
            data: { id: id },
            success: function(response) {
                // Refresh personnel table after successful deletion
                refreshPersonnelTable();

                // Show toast notification for account deletion
                Toastify({
                    text: "Account Deleted!",
                    duration: 3000, // 3 seconds
                    gravity: "top", // Displayed at the top
                    position: "center", // Positioned to the right
                    backgroundColor: "linear-gradient(to right, #ffa500, #ff6347)",
                }).showToast();
            },
            error: function(xhr, status, error) {
                console.error("Error deleting personnel:", error);
                // Handle error
            }
        });
    };




    // REFRESH BUTTON





    // Event listener for refresh button
    $("#refreshBtn").click(function () {
        refreshFilterOptions();
        if($("#departmentsBtn").hasClass("active")){
            populateDepartmentsTable();
        }else if ($("#locationsBtn").hasClass("active")){
            populateLocationsTable();
        } else {
            refreshPersonnelTable();
        }        
    });






    // SEARCH & FILTER BUTTON

    $("#personnelBtn").click(function () {
        $("#filterBtn").attr("disabled", false);
        $("#departmentFilterSelect").val("all"); // Reset the selected department filter
        $("#locationFilterSelect").val("All Locations"); // Reset the selected location filter
        // Call function to refresh department table
    });

    $("#departmentsBtn").click(function () {
        $("#filterBtn").attr("disabled", true);
        // Call function to refresh department table
    });

    $("#locationsBtn").click(function () {
        $("#filterBtn").attr("disabled", true);
        // Call function to refresh department table
    });

    

    $("#searchInp").on("input", function () {
        
        var query = $(this).val().toLowerCase().trim(); // Get the search query and convert to lowercase

        // Check which tab is currently active
        if ($("#departmentsBtn").hasClass("active")) {
            
            var query = $(this).val().toLowerCase().trim(); // Get the search query and convert to lowercase
            var selectedLocationId = $("#departmentLocationFilterSelect").val();

            
                // If the location filter is set to 'All Locations', filter by search query only
                searchDepartments(query);
            
        } else if ($("#locationsBtn").hasClass("active")) {
            // Check if the search query is not empty
            if (query !== "") {
                // Filter the rows in the locations table based on the search query
                $("#locationsTableBody tr").each(function () {
                    var row = $(this);
                    var locationName = row.find("td:first-child").text().toLowerCase().trim(); // Get the location name from the first column and convert to lowercase
    
                    // Check if the location name contains the search query
                    if (locationName.includes(query)) {
                        row.show(); // Show the row if the location name matches the search query
                    } else {
                        row.hide(); // Hide the row if it does not match the search query
                    }
                });
            } else {
                // If the search query is empty, show all rows in the locations table
                $("#locationsTableBody tr").show();
            }
        } else {
            var query = $(this).val().toLowerCase(); // Get the search query and convert to lowercase
            var departmentFilter = $("#departmentFilterSelect").val().toLowerCase(); // Get the selected department filter
            var locationFilter = $("#locationFilterSelect").find(":selected").text().toLowerCase(); // Get the selected location filter
        
            $("#personnelTableBody tr").each(function () {
                var row = $(this);
                var fullName = row.find("td:first-child").text().toLowerCase(); // Get the full name from the first column and convert to lowercase
        
                // Modify the full name to match "FirstName LastName" format
                var lastName = fullName.split(',')[0].trim();
                var firstName = fullName.split(',')[1].trim();
                var formattedFullName = firstName + " " + lastName;
        
                var departmentMatch = departmentFilter === "all" || row.find("td:nth-child(2)").text().toLowerCase().trim() === departmentFilter;
                var locationMatch = locationFilter === "all locations" || row.find("td:nth-child(3)").text().toLowerCase().trim() === locationFilter;
        
                // Check if the formatted full name contains the search query and matches the current filters
                if (formattedFullName.includes(query) && departmentMatch && locationMatch) {
                    row.show(); // Show the row if the formatted full name matches the search query and the current filters
                } else {
                    row.hide(); // Hide the row if it does not match the search query or the current filters
                }
                
            });
            
        };

        if (($("#personnelBtn").hasClass("active") && $("#personnelTableBody tr:visible").length === 0) || ($("#departmentsBtn").hasClass("active") && $("#departmentsTableBody tr:visible").length === 0) || ($("#locationsBtn").hasClass("active") && $("#locationsTableBody tr:visible").length === 0) ) {
            Toastify({
                text: "No Matching Results",
                duration: 3000,
                gravity: "center",
                position: "center",
                backgroundColor: "red",
            }).showToast();
        };
        
    });

    // Event listener for filter button
    $("#filterBtn").click(function () {
        // Open filter modal
        $('#filterModal').modal('show'); 
    });

    // filter modal show event listener
    $("#filterModal").off("show.bs.modal").on("show.bs.modal", function(e) {
        // Event listener for department filter change
        $("#departmentFilterSelect").change(function () {
            var departmentFilter = $(this).val().toLowerCase();
            // Update location filter to default value
            $("#locationFilterSelect").val("All Locations");
            filterByDepartment(departmentFilter);
        });

        // Event listener for location filter change
        $("#locationFilterSelect").change(function () {
            var locationFilter = $(this).find(":selected").text().toLowerCase();
            // Update department filter to default value
            $("#departmentFilterSelect").val("all");
            filterByLocation(locationFilter);
        });
    });


    function refreshFilterOptions() {
        // Clear the selected values of filter selectors
        $("#departmentFilterSelect").val("all");
        $("#locationFilterSelect").val("All Locations");
        $("#departmentLocationFilterSelect").val("all");
    };

    // Personnel Tab search & filter

    // Function to populate departments dropdown
    function populateDepartmentsDropdown() {
        // Clear existing options
        $("#departmentFilterSelect").empty();

        // Add initial option for all departments
        $("#departmentFilterSelect").append($('<option>', {
            value: "all",
            text: "All Departments"
        }));

        // Fetch departments data
        $.ajax({
            url: "libs/php/getAllDepartments.php",
            type: "GET",
            dataType: "json",
            success: function(response) {
                if (response.status.code === "200") {
                    // Sort departments alphabetically by name
                    response.data.sort((a, b) => a.name.localeCompare(b.name));

                    // Populate dropdown with department options
                    response.data.forEach(function(department) {
                        $("#departmentFilterSelect").append($('<option>', {
                            value: department.name,
                            text: department.name
                        }));
                    });
                } else {
                    console.error("Failed to fetch departments:", response.status.description);
                }
            },
            error: function(xhr, status, error) {
                console.error("Error fetching departments:", error);
            }
        });
    };


    // Function to populate locations dropdown
    function populateLocationsDropdown() {
    
        // Fetch locations data
        $.ajax({
            url: "libs/php/getAllLocations.php",
            type: "GET",
            dataType: "json",
            success: function(locationsResponse) {
                console.log("Locations:", locationsResponse.data); // Log locations
                if (locationsResponse.status.code === 200) {
                    // Populate the dropdown with locations
                    $("#locationFilterSelect").empty(); // Clear existing options
                    $("#locationFilterSelect").append($('<option>', {
                        value: 'All Locations', // Initial dropdown option
                        text: 'All Locations'
                    }));
                    // Loop through locations and add them to the dropdown
                    locationsResponse.data.forEach(function(location) {
                        $("#locationFilterSelect").append($('<option>', {
                            value: location.id,
                            text: location.name
                        }));
                    });
                } else {
                    console.error("Failed to fetch locations:", locationsResponse.status.description);
                }
            },
            error: function(xhr, status, error) {
                console.error("Error fetching locations:", error);
            }
        });
    };

    // Function to filter by department
    function filterByDepartment(departmentFilter) {
        var locationFilter = $("#locationFilterSelect").find(":selected").text().toLowerCase(); // Get the selected location filter
        var query = $("#searchInp").val().toLowerCase(); // Get the search query

        $("#personnelTableBody tr").each(function () {
            var row = $(this);
            var department = row.find("td:nth-child(2)").text().toLowerCase().trim();
            var location = row.find("td:nth-child(3)").text().toLowerCase().trim();
            var fullName = row.find("td:first-child").text().toLowerCase(); // Get the full name from the first column and convert to lowercase

            var departmentMatch = departmentFilter === "all" || department === departmentFilter;
            var locationMatch = locationFilter === "all locations" || location === locationFilter;
            var queryMatch = fullName.includes(query); // Check if the formatted full name contains the search query

            if (departmentMatch && locationMatch && queryMatch) {
                row.show(); // Show the row if it matches both department, location filters, and search query
            } else {
                row.hide(); // Hide the row if it doesn't match both filters and search query
            }
        });
    };

    // Function to filter by location
    function filterByLocation(locationFilter) {
        var departmentFilter = $("#departmentFilterSelect").val().toLowerCase(); // Get the selected department filter
        var query = $("#searchInp").val().toLowerCase(); // Get the search query

        $("#personnelTableBody tr").each(function () {
            var row = $(this);
            var department = row.find("td:nth-child(2)").text().toLowerCase().trim();
            var location = row.find("td:nth-child(3)").text().toLowerCase().trim();
            var fullName = row.find("td:first-child").text().toLowerCase(); // Get the full name from the first column and convert to lowercase

            var departmentMatch = departmentFilter === "all" || department === departmentFilter;
            var locationMatch = locationFilter === "all locations" || location === locationFilter;
            var queryMatch = fullName.includes(query); // Check if the formatted full name contains the search query

            if (departmentMatch && locationMatch && queryMatch) {
                row.show(); // Show the row if it matches both department, location filters, and search query
            } else {
                row.hide(); // Hide the row if it doesn't match both filters and search query
            }
        });
    };


    // Departments Tab search & filter



    // Function to populate locations dropdown in the departments filter modal
    function populateDepartmentLocationsDropdown() {
        // Clear existing options
        $("#departmentLocationFilterSelect").empty();

        // Add initial option for all locations
        $("#departmentLocationFilterSelect").append($('<option>', {
            value: "all",
            text: "All Locations"
        }));

        // Fetch locations data
        $.ajax({
            url: "libs/php/getAllLocations.php",
            type: "GET",
            dataType: "json",
            success: function(response) {
                if (response.status.code === 200) {
                    // Sort locations alphabetically by name
                    response.data.sort(function(a, b) {
                        return a.name.localeCompare(b.name);
                    });

                    // Populate dropdown with sorted location options
                    response.data.forEach(function(location) {
                        $("#departmentLocationFilterSelect").append($('<option>', {
                            value: location.id,
                            text: location.name
                        }));
                    });
                } else {
                    console.error("Failed to fetch locations:", response.status.description);
                }
            },
            error: function(xhr, status, error) {
                console.error("Error fetching locations:", error);
            }
        });
    };



    
    function searchDepartments(query) {
        $("#departmentsTableBody tr").each(function () {
            var departmentRow = $(this);
            var departmentName = departmentRow.find("td:first-child").text().toLowerCase();
    
            if (departmentName.includes(query)) {
                departmentRow.show();
            } else {
                departmentRow.hide();
            }
        });
    };


    
    // Call the function to populate the dropdown
    populateDepartmentLocationsDropdown();

    // Call the function to populate departments dropdown
    populateDepartmentsDropdown();

    // Call the function to populate locations dropdown
    populateLocationsDropdown();

    





    // ADD BUTTON




    // Event listener for add button
    $("#addBtn").click(function () {
        // Check which tab is currently active
        if ($("#departmentsBtn").hasClass("active")) {
            // Open add department modal
            $("#addDepartmentsModal").modal("show");

        } else if ($("#locationsBtn").hasClass("active")) {
            $("#addLocationModal").modal("show");
        } else {
            // Open add personnel modal
            $("#addPersonnelModal").modal("show");

        }
    });

    // add personnel modal show event listener
    $("#addPersonnelModal").on("show.bs.modal", function(e) {
        // Fetch department options via AJAX
        $.ajax({
            url: "libs/php/getPersonnelByID.php",
            type: "GET",
            dataType: "json",
            success: function (response) {
                if (response.status.code === "200") {
                    // Clear existing options
                    $("#addPersonnelDepartment").empty();

                    // Populate department options
                    $.each(response.data.department, function (index, department) {
                        $("#addPersonnelDepartment").append($('<option>', {
                            value: department.id,
                            text: department.name
                        }));
                    });
                } else {
                    // Error handling
                    console.error("Failed to fetch department options");
                }
            },
            error: function (xhr, status, error) {
                // Error handling for AJAX request
                console.error(xhr.responseText);
                alert("Error: Failed to fetch department options");
            }  
        });    
    });

    // Event listener for form submission
    $("#addPersonnelForm").on("submit", function (e) {
        // Prevent the default form submission
        e.preventDefault();
        
        // Collect form data
        var formData = {
            firstName: $("#addPersonnelFirstName").val(),
            lastName: $("#addPersonnelLastName").val(),
            jobTitle: $("#addPersonnelJobTitle").val(),
            email: $("#addPersonnelEmailAddress").val(),
            departmentID: $("#addPersonnelDepartment").val() // Assuming departmentID is selected from a dropdown
        };

        // Send AJAX request to addPersonnel.php
        $.ajax({
            type: "POST",
            url: "libs/php/addPersonnel.php",
            data: formData,
            dataType: "json",
            success: function (response) {
                // Check the status of the response
                if (response.status === "success") {
                    // Personnel added successfully
                    Toastify({
                        text: "Personnel added successfully",
                        duration: 3000, // 3 seconds
                        gravity: "top", // Displayed at the top
                        position: "center", // Positioned to the center
                        backgroundColor: "linear-gradient(to right, #00b09b, #96c93d)", // Green background
                    }).showToast();
                    refreshPersonnelTable();
                    
                    $("#addPersonnelModal").modal("hide");
        
                } else {
                    // Error adding personnel
                    alert(response.message);
                }
            },
            error: function (xhr, status, error) {
                // Error handling for AJAX request
                console.error(xhr.responseText);
                alert("Error: " + xhr.responseText);
            }
        });
    });

    // Event listener for modal close event
    $("#addPersonnelModal").on("hidden.bs.modal", function () {
        // Empty the form fields
        $("#addPersonnelFirstName").val("");
        $("#addPersonnelLastName").val("");
        $("#addPersonnelJobTitle").val("");
        $("#addPersonnelEmailAddress").val("");
        $("#addPersonnelDepartment").val(""); 
    });


    // add department modal show event listener
    $("#addDepartmentsModal").on("show.bs.modal", function(e) {
        // Fetch location options via AJAX
        $.ajax({
            url: "libs/php/getAllLocations.php",
            type: "GET",
            dataType: "json",
            success: function (response) {
                if (response.status.code === 200) {
                    // Clear existing options
                    $("#addDepartmentLocation").empty();

                    // Populate location options
                    response.data.forEach(function (location) {
                        $("#addDepartmentLocation").append($('<option>', {
                            value: location.id,
                            text: location.name
                        }));
                    });
                } else {
                    // Error handling
                    console.error("Failed to fetch location options");
                }
            },
            error: function (xhr, status, error) {
                // Error handling for AJAX request
                console.error("Error fetching locations:", error);
                alert("Error: Failed to fetch location options");
            }
        });
    });

    // Event listener for form submission in the "Add Department" modal
    $('#addDepartmentForm').submit(function(e) {
        e.preventDefault();

        // Get department name from the input field
        var departmentName = $('#addDepartmentName').val();

        // Get location ID from the select field
        var locationID = $('#addDepartmentLocation').val();

        console.log('Location ID:', locationID);
        console.log('Department Name:', departmentName);

        // Check if department name and location ID are valid
        if (departmentName.trim() === '' || isNaN(locationID)) {
            alert('Please fill in all fields.');
            return;
        }

        // Set the location ID to the hidden input field
        $('#addDepartmentLocationID').val(locationID);

        // AJAX POST request to add department
        $.ajax({
            url: 'libs/php/addDepartment.php',
            type: 'POST',
            dataType: 'json',
            data: {
                departmentName: departmentName,
                locationID: locationID
            },
            success: function(response) {
                // Handle success response
                if (response.status === 'success') {
                    // Department added successfully
                    Toastify({
                        text: "Department created successfully",
                        duration: 3000,
                        gravity: "top",
                        position: "center",
                        backgroundColor: "linear-gradient(to right, #00b09b, #96c93d)",
                    }).showToast();

                    // Reload or refresh departments table
                    populateDepartmentsTable();

                    // Close the modal
                    $('#addDepartmentsModal').modal('hide');
                } else {
                    // Handle error response
                    alert('Failed to add department. Please try again.');
                }
            },
            error: function(xhr, status, error) {
                // Handle AJAX error
                console.error(xhr.responseText);
                alert('Error: ' + error);
            }
        });
    });

    // Event listener for modal close event
    $("#addDepartmentsModal").on("hidden.bs.modal", function () {
        // Empty the form fields
        $("#addDepartmentName").val("");
    });









    // DEPARTMENTS

    









    // Call the function to populate departments table when the departments button is clicked
    $("#departmentsBtn").click(function() {
        populateDepartmentsTable();
    });



    function populateDepartmentsTable() {
        // Set placeholder for search input
        $("#searchInp").attr("placeholder", "search");
        $("#searchInp").val("");
    
        $.ajax({
            url: "libs/php/getAllDepartments.php",
            type: "GET",
            dataType: "json",
            success: function(response) {
                console.log("Departments:", response.data); // Log departments
                if (response.status.code === "200") {
                    // Clear existing table rows
                    var table = $("#departmentsTableBody");
                    table.empty();
    
                    // Sort departments alphabetically by name
                    var departments = response.data.sort((a, b) => a.name.localeCompare(b.name));
    
                    // Fetch all locations
                    $.ajax({
                        url: "libs/php/getAllLocations.php",
                        type: "GET",
                        dataType: "json",
                        success: function(locationsResponse) {
                            console.log("Locations:", locationsResponse.data); // Log locations
                            if (locationsResponse.status.code === 200) {
                                var locationsMap = {};
                                locationsResponse.data.forEach(function(location) {
                                    locationsMap[location.id] = location.name;
                                });
                                console.log("Locations Map:", locationsMap); // Log locations map
    
                                var rowsHTML = ""; // Variable to store HTML for all rows
    
                                departments.forEach(function(department) {
                                    var departmentID = department.id;
                                    var departmentName = department.name;
                                    var locationName = locationsMap[department.locationID];
    
                                    // Creating edit and delete buttons
                                    var editButtonHTML = '<button class="btn btn-primary btn-sm text-end text-end" data-id="' + departmentID + '" data-bs-toggle="modal" data-bs-target="#editDepartmentsModal"><i class="fa-solid fa-pencil fa-fw"></i></button>';
                                    var deleteButtonHTML = '<button class="btn btn-primary btn-sm deleteDepartmentBtn text-end" data-id="' + departmentID + '"><i class="fa-solid fa-trash fa-fw"></i></button>';
    
                                    // Creating a row HTML for the department
                                    var rowHTML = "<tr data-department-id='" + departmentID + "' data-location-id='" + department.locationID + "'>";
                                    rowHTML += "<td class='align-middle'>" + departmentName + "</td>";
                                    rowHTML += "<td class='align-middle'>" + locationName + "</td>";
                                    rowHTML += "<td class='text-end align-middle'>" + editButtonHTML + deleteButtonHTML + "</td>";
                                    rowHTML += "</tr>";
    
                                    rowsHTML += rowHTML; // Append row HTML to rowsHTML
                                });
    
                                // Append all rows HTML to the table
                                if (rowsHTML !== "") {
                                    table.append(rowsHTML);
                                } else {
                                    table.append('<tr><td colspan="3" class="align-middle">No departments available</td></tr>');
                                }
                            } else {
                                console.error("Failed to fetch locations:", locationsResponse.status.description);
                            }
                        },
                        error: function(xhr, status, error) {
                            console.error("Error fetching locations:", error);
                        }
                    });
                } else {
                    console.error("Failed to fetch departments:", response.status.description);
                }
            },
            error: function(xhr, status, error) {
                console.error("Error fetching departments:", error);
            }
        });
    };
    

    // Function to populate location options dynamically
    function populateLocationOptions(selectElement, selectedLocation) {
        // Assuming you have an AJAX call to fetch location options
        $.ajax({
            url: "libs/php/getAllLocations.php",
            type: "GET",
            dataType: "json",
            success: function(response) {
                if (response.status.code === 200) {
                    var locations = response.data;
                    $(selectElement).empty(); // Clear existing options
                    locations.forEach(function(location) {
                        var option = $("<option>").val(location.name).text(location.name);
                        if (location.name === selectedLocation) {
                            option.attr("selected", "selected");
                        }
                        $(selectElement).append(option);
                    });
                } else {
                    console.error("Failed to fetch locations:", response.status.description);
                }
            },
            error: function(xhr, status, error) {
                console.error("Error fetching locations:", error);
            }
        });
    };



    // Edit departments event listeners


    // Add department modal show event listener
    $("#editDepartmentsModal").on("show.bs.modal", function(e) {
        var departmentID = $(e.relatedTarget).data("id"); // Get the department ID from the clicked edit button
        console.log("Department ID:", departmentID);
        
        // Fetch department details
        $.ajax({
            url: "libs/php/getAllDepartments.php",
            type: "GET",
            dataType: "json",
            success: function(response) {
                console.log("Departments Response:", response);
                if (response.status.code === "200") {
                    // Find the department by ID
                    var department = response.data.find(function(dept) {
                        return dept.id === String(departmentID); // Convert departmentID to string for comparison
                    });
                    console.log("Department:", department);
                    
                    if (department) {
                        var departmentName = department.name;
                        var locationID = department.locationID;
                        console.log("Department Name:", departmentName);
                        console.log("Location ID:", locationID);
                        
                        // Set original department name
                        $("#originalDepartmentName").val(departmentName);
                        
                        // Set original department ID
                        $("#editDepartmentID").val(departmentID);
                        
                        // Set the current department name in the input field
                        $("#editDepartmentName").val(departmentName);
                        
                        // Fetch location name
                        $.ajax({
                            url: "libs/php/getAllLocations.php",
                            type: "GET",
                            dataType: "json",
                            success: function(locationsResponse) {
                                console.log("Locations Response:", locationsResponse);
                                if (locationsResponse.status.code === 200) {
                                    var location = locationsResponse.data.find(function(loc) {
                                        return loc.id === locationID;
                                    });
                                    console.log("Location:", location);
                                    
                                    if (location) {
                                        var locationName = location.name;
                                        console.log("Location Name:", locationName);
                                        
                                        // Set original location name
                                        $("#originalLocationName").val(locationName);
                                        
                                        // Set original location ID
                                        $("#originalLocationID").val(locationID);
                                        
                                        // Populate the location dropdown
                                        populateLocationOptions("#editDepartmentLocation", locationName);
                                    }
                                } else {
                                    console.error("Failed to fetch locations:", locationsResponse.status.description);
                                }
                            },
                            error: function(xhr, status, error) {
                                console.error("Error fetching locations:", error);
                            }
                        });
                    } else {
                        console.error("Department not found.");
                    }
                } else {
                    console.error("Failed to fetch departments:", response.status.description);
                }
            },
            error: function(xhr, status, error) {
                console.error("Error fetching departments:", error);
            }
        });
    });


    // Event listener for form submission in the "Edit Department" modal
    $('#editDepartmentForm').submit(function(e) {
        e.preventDefault();

        // Get the changed values from the form
        var newDepartmentName = $('#editDepartmentName').val();
        var newDepartmentLocation = $('#editDepartmentLocation').val();
        var originalDepartmentName = $('#originalDepartmentName').val();

        // Fetch the location ID using the location name
        $.ajax({
            url: "libs/php/getAllLocations.php",
            type: "GET",
            dataType: "json",
            success: function(response) {
                if (response.status.code === 200) {
                    const locations = response.data;
                    const location = locations.find(loc => loc.name === newDepartmentLocation);
                    if (location) {
                        newDepartmentLocation = location.id;

                        // Make an AJAX request to updateDepartment.php
                        $.ajax({
                            url: "libs/php/updateDepartment.php",
                            type: "POST",
                            data: {
                                newDepartmentName: newDepartmentName,
                                newDepartmentLocation: newDepartmentLocation,
                                originalDepartmentName: originalDepartmentName
                            },
                            dataType: "json",
                            success: function(response) {
                                if (response.status === 'success') {
                                    // Department updated successfully
                                    Toastify({
                                        text: "Department updated successfully",
                                        duration: 3000,
                                        gravity: "top",
                                        position: "center",
                                        backgroundColor: "linear-gradient(to right, #00b09b, #96c93d)",
                                    }).showToast();

                                    // Reload or refresh departments table
                                    populateDepartmentsTable();

                                    // Close the modal
                                    $('#editDepartmentsModal').modal('hide');
                                } else {
                                    // Handle error
                                    alert('Error: ' + response.message);
                                }
                            },
                            error: function(xhr, status, error) {
                                // Handle AJAX error
                                console.error("Error: " + error);
                                alert('Error: ' + error);
                            }
                        });
                    } else {
                        console.error("Location not found: " + newDepartmentLocation);
                    }
                } else {
                    console.error("Failed to fetch locations: " + response.status.description);
                }
            },
            error: function(xhr, status, error) {
                // Handle AJAX error
                console.error("Error: " + error);
                alert('Error: ' + error);
            }
        });
    });

    // Delete departments event listeners

    // Event listener for delete buttons with class .deleteDepartmentBtn to open the modal
    $(document).on("click", ".deleteDepartmentBtn", function() {
        // Retrieve the department ID associated with the row
        var departmentID = $(this).closest("tr").attr("data-department-id");
        console.log('DepartmentID: ' + departmentID);

        // Make AJAX call to get the count of personnel registered to the department
        $.ajax({
            url: "libs/php/getAll.php",
            type: "GET",
            dataType: "json",
            success: function(response) {
                if (response.status.code === "200") {
                    // Make AJAX call to retrieve department information by ID
                    $.ajax({
                        url: "libs/php/getDepartmentByID.php",
                        type: "GET",
                        data: { id: departmentID },
                        dataType: "json",
                        success: function(departmentResponse) {
                            if (departmentResponse.status.code === "200" && departmentResponse.data.length > 0) {
                                var departmentName = departmentResponse.data[0].name;
                                // Filter personnel to get count for the specific department
                                var departmentPersonnelCount = response.data.filter(function(person) {
                                    return person.department === departmentName;
                                }).length;
                                console.log('departmentPersonnelCount: ' + departmentPersonnelCount);

                                // If there are no personnel registered to the department, proceed with deletion
                                if (departmentPersonnelCount === 0) {
                                    // Show the confirmation modal
                                    $('#departmentsConfirmationModal .modal-body').html("Are you sure you want to delete the entry for <strong>" + departmentName + "</strong>?");

                                    // Update YES button data attribute with department ID
                                    $('#DepartmentsConfirmDeleteBtn').data('department-id', departmentID);

                                    // Show confirmation modal
                                    $('#departmentsConfirmationModal').modal('show');
                                } else {
                                    // Show the "Cannot Delete Department" modal
                                    $('#cantDeleteDeptName').text(departmentName); // Set department name in the modal
                                    $('#personnelCount').text(departmentPersonnelCount); // Set personnel count in the modal
                                    if (departmentPersonnelCount === 1) {
                                        $('#employeeOrEmployees').text('employee');
                                    } else {
                                        $('#employeeOrEmployees').text('employees');
                                    }
                                    $('#cantDeleteDepartmentModal').modal('show');
                                }
                            } else {
                                console.error("Department not found with ID:", departmentID);
                            }
                        },
                        error: function(xhr, status, error) {
                            console.error("Error fetching department data:", status, error);
                        }
                    });
                } else {
                    console.error("Error fetching personnel data:", response.status.description);
                }
            },
            error: function(xhr, status, error) {
                console.error("AJAX request failed:", status, error);
            }
        });
    });

    // Event listener for the "Delete" button within the confirmation modal
    $(document).on("click", "#DepartmentsConfirmDeleteBtn", function() {
        // Retrieve the department ID stored in the data attribute
        var departmentID = $(this).data('department-id');

        // Send an AJAX request to deleteDepartmentByID.php
        $.ajax({
            url: "libs/php/deleteDepartmentByID.php",
            type: "GET",
            data: {
                id: departmentID
            },
            dataType: "json",
            success: function(response) {
                // Check if deletion was successful
                if (response.status.code === "200") {
                    // Department added successfully
                    Toastify({
                        text: "Department Deleted!",
                        duration: 3000,
                        gravity: "top",
                        position: "center",
                        backgroundColor: "linear-gradient(to right, #ffa500, #ff6347)",
                    }).showToast();
                    // Reload the table after successful deletion
                    populateDepartmentsTable();
                } else {
                    // Handle errors if deletion failed
                    console.error("Failed to delete department: " + response.status.description);
                }
            },
            error: function(xhr, status, error) {
                // Handle AJAX errors
                console.error("AJAX request failed:", status, error);
            }
        });

        // Hide the confirmation modal after processing the deletion
        $('#departmentsConfirmationModal').modal('hide');
    });


   
    




    
    // LOCATIONS







    $("#locationsBtn").click(function () {
        // Refresh location table
        populateLocationsTable();
    });

    function populateLocationsTable() {
        // Set placeholder for search input
        $("#searchInp").attr("placeholder", "search");
        $("#searchInp").val("");
    
        $.ajax({
            url: "libs/php/getAllLocations.php",
            type: "GET",
            dataType: "json",
            success: function(response) {
                console.log("Locations:", response.data); // Log locations
                if (response.status.code === 200) {
                    // Clear existing table rows
                    var table = $("#locationsTableBody");
                    table.empty();
    
                    // Sort locations alphabetically by name
                    var locations = response.data.sort((a, b) => a.name.localeCompare(b.name));
    
                    var rowsHTML = ""; // Variable to store HTML for all rows
    
                    locations.forEach(function(location) {
                        var locationID = location.id;
                        var locationName = location.name;
                        console.log('locationID: ' + locationID + ' locationName: '+ locationName);
                        console.log('type of locationID: ' + typeof(locationID) + ' type of locationName: '+ typeof(locationName));
                        //results logged: type of locationID: string type of locationName: string
    
                        // Creating edit and delete buttons
                        var editButtonHTML = '<button class="btn btn-primary btn-sm text-end text-end" data-bs-toggle="modal" data-bs-target="#editLocationModal" data-id="' + locationID + '"><i class="fa-solid fa-pencil fa-fw"></i></button>';
                        var deleteButtonHTML = '<button class="btn btn-primary btn-sm deleteLocationBtn text-end" data-id="' + locationID + '"><i class="fa-solid fa-trash fa-fw"></i></button>';
    
                        // Creating a row HTML for the location
                        var rowHTML = "<tr data-location-id='" + locationID + "'>";
                        rowHTML += "<td class='align-middle'>" + locationName + "</td>";
                        rowHTML += "<td class='text-end align-middle'>" + editButtonHTML + deleteButtonHTML + "</td>";
                        rowHTML += "</tr>";
    
                        rowsHTML += rowHTML; // Append row HTML to rowsHTML
                    });
    
                    // Append all rows HTML to the table
                    if (rowsHTML !== "") {
                        table.append(rowsHTML);
                    } else {
                        table.append('<tr><td colspan="2" class="align-middle">No locations available</td></tr>');
                    }
                } else {
                    console.error("Failed to fetch locations:", response.status.description);
                }
    
            },
            error: function(xhr, status, error) {
                console.error("Error fetching locations:", error);
            }
        });
    };
    
    


    function updateLocation(originalLocationID, originalLocationName, updatedLocationName, callback) {
        $.ajax({
            url: "libs/php/updateLocation.php",
            type: "POST",
            data: {
                originalLocationID: originalLocationID,
                originalLocationName: originalLocationName,
                updatedLocationName: updatedLocationName
            },
            success: function(response) {
                console.log('Location updated successfully');
                if (callback) {
                    callback();
                }
            },
            error: function(jqXHR, textStatus, errorThrown) {
                console.error("Error updating location:", textStatus, errorThrown);
            }
        });
    };

    function addLocation() {
        var location_name = $('#addLocationName').val();
    
        $.ajax({
            url: 'libs/php/addLocation.php',
            type: 'POST',
            data: { location_name: location_name },
            success: function (response) {
                var json = JSON.parse(response);
    
                if (json.status == 'success') {
                    // Location added successfully
                    Toastify({
                        text: "Location added successfully",
                        duration: 3000,
                        gravity: "top",
                        position: "center",
                        backgroundColor: "linear-gradient(to right, #00b09b, #96c93d)",
                    }).showToast();
    
                    // Refresh the table
                    populateLocationsTable();
                } else {
                    alert(json.message);
                }
            },
            error: function (xhr, status, error) {
                alert('Error: ' + error);
            }
        });
    };

    $("#addLocationForm").submit(function(event) {
        event.preventDefault(); // Prevent default form submission behavior
        addLocation();
        $('#addLocationModal').modal('hide');
        $('#addLocationName').val('');
    });

    // Add department modal show event listener
    $("#editLocationModal").on("show.bs.modal", function(e) {
        // Get the original location name and ID from the data attributes of the button
        var ogLocationName = $(e.relatedTarget).closest("tr").find("td:first").text();
        var ogLocationId = $(e.relatedTarget).closest("tr").data("location-id");
        console.log('ogLocationName: ' + ogLocationName + ' ogLocationId: ' + ogLocationId);
        console.log('type of ogLocationName: ' + typeof(ogLocationName) + ' type of ogLocationId: ' + typeof(ogLocationId));
        //results logged: 'type of ogLocationName: string type of ogLocationId: number' 

        // Set the original location name and ID as the values of the hidden inputs in the edit location modal
        $("#ogLocationName").val(ogLocationName);
        $("#ogLocationID").val(ogLocationId);
        $("#editLocationName").val(ogLocationName);
    });


    $("#editLocationForm").submit(function(event) {
        event.preventDefault();
    
        var originalLocationID = $("#ogLocationID").val();
        var originalLocationName = $("#ogLocationName").val();
        var updatedLocationName = $("#editLocationName").val();
    
        updateLocation(originalLocationID, originalLocationName, updatedLocationName, function() {
            // Location Details Updated!
            Toastify({
                text: "Location Details Updated!",
                duration: 3000,
                gravity: "top",
                position: "center",
                backgroundColor: "linear-gradient(to right, #00b09b, #96c93d)",
            }).showToast();
    
            // Hide the edit location modal
            $("#editLocationModal").modal("hide");
    
            // Refresh the locations table
            populateLocationsTable();
        });
    });


    // Function to get location name by ID
    function getLocationName(locationID, locationsData) {
        var locationName = "";
        var location = locationsData.find(function(loc) {
            return loc.id === locationID;
        });
        if (location) {
            locationName = location.name;
        }
        return locationName;
    };

    // Function to check personnel count for a location
    function checkPersonnelCount(locationID, locationName) {
        // Make AJAX call to get the count of personnel registered to the location
        $.ajax({
            url: "libs/php/getAll.php",
            type: "GET",
            dataType: "json",
            success: function(response) {
                if (response.status.code === "200") {
                    // Filter personnel to get count for the specific location
                    var locationPersonnelCount = response.data.filter(function(person) {
                        return person.location === locationName;
                    }).length;

                    // If there are no personnel registered to the location, proceed with deletion
                    if (locationPersonnelCount === 0) {
                        $("#locationConfirmDeleteBtn").data("location-id", locationID);
                        $("#locationConfirmationModal").modal("show");
                    } else {
                        // Show the "Cannot Delete Location" modal
                        $("#cantDeleteLocName").text(locationName); // Set location name in the modal
                        $("#locationPersonnelCount").text(locationPersonnelCount); // Set personnel count in the modal
                        if (locationPersonnelCount === 1) {
                            $("#locEmployeeOrEmployees").text("employee");
                        } else {
                            $("#locEmployeeOrEmployees").text("employees");
                        }
                        $("#cantDeleteLocationModal").modal("show");
                    }
                } else {
                    console.error("Error fetching personnel data:", response.status.description);
                }
            },
            error: function(xhr, status, error) {
                console.error("AJAX request failed:", status, error);
            }
        });
    };


    // Attach event handler to a static parent element
    $("#locationsTableBody").on("click", ".deleteLocationBtn", function() {
        var locationID = $(this).closest("tr").attr("data-location-id");

        // Make AJAX call to get the location name by ID
        $.ajax({
            url: "libs/php/getAllLocations.php",
            type: "GET",
            dataType: "json",
            success: function(response) {
                if (response.status.code === 200) {
                    var locationName = getLocationName(locationID, response.data);
                    $("#locationToDeleteName").text(locationName); // Set location name in the modal body
                    checkPersonnelCount(locationID, locationName);
                } else {
                    console.error("Error fetching location data:", response.status.description);
                }
            },
            error: function(xhr, status, error) {
                console.error("AJAX request failed:", status, error);
            }
        });
    });

    // Event listener for the "Delete" button within the confirmation modal
    $("#locationConfirmDeleteBtn").on("click", function() {
        var locationID = $(this).data("location-id");
        $.ajax({
            url: "libs/php/deleteLocation.php",
            type: "POST",
            data: { location_id: locationID }, // Add location_id here
            dataType: "json",
            success: function(response) {
                if (response.status.code === 200) {
                    console.log("Location deleted successfully:", locationID);
                    Toastify({
                        text: "Location Deleted!",
                        duration: 3000,
                        gravity: "top",
                        position: "center",
                        backgroundColor: "linear-gradient(to right, #ffa500, #ff6347)",
                    }).showToast();

                    $("#locationConfirmationModal").modal("hide");
                    populateLocationsTable(); // Refresh the locations list
                } else {
                    console.error("Failed to delete location:", response.status.description);
                }
            },
            error: function(xhr, status, error) {
                console.error("Error deleting location:", error);
            }
        });
    });



});