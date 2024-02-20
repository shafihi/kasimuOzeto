$(document).ready(function () {
    
    $(window).on('load', function() {
        // Hide the preloader
        $('#main-pre-load').addClass('fadeOut');
    });





  // PERSONNEL





  // Event listeners for tab buttons
    $("#personnelBtn").click(function () {
        refreshPersonnelTable();
    });


    // Function to refresh personnel table
    function refreshPersonnelTable() {
        // Show preloader animation
        $('#main-pre-load').removeClass('fadeOut');

        $.ajax({
            url: "libs/php/getAll.php",
            type: "GET",
            dataType: "json",
            success: function (result) {
                // Sort data by last name
                result.data.sort((a, b) => (a.lastName > b.lastName) ? 1 : ((b.lastName > a.lastName) ? -1 : 0));
                populatePersonnelTable(result.data);

                // Hide preloader animation
                $('#main-pre-load').addClass('fadeOut');

            },
            error: function (jqXHR, textStatus, errorThrown) {
                console.error("Error refreshing personnel table:", textStatus, errorThrown);
                // Hide preloader animation in case of error
                $('#main-pre-load').addClass('fadeOut');
            }
        });
    };

    $('#main-pre-load').removeClass('fadeOut');

    // Function to populate personnel table
    function populatePersonnelTable(data) {
        $("#searchInp").attr("placeholder", "Search by personnel");
        $("#searchInp").val("");
        var table = $("#personnelTableBody");
        table.empty();


        if (data.length > 0) {
            data.forEach(function (person) {
                // Fetch ID for the current person
                getIDByEmail(person.firstName, person.lastName, person.email)
                    .then(function(result) {
                        var id = result.id; // Retrieve the ID from the response

                        // Create table row
                        var row = $("<tr>");
                        row.append($("<td>").text(person.lastName + ", " + person.firstName));
                        row.append($("<td>").text(person.department));
                        row.append($("<td>").text(person.location)); 
                        row.append($("<td>").text(person.email));
                        
                        var editButton = $("<button>").addClass("btn btn-primary btn-sm text-end")
                            .attr({
                                "type": "button",
                                "data-bs-toggle": "modal",
                                "data-bs-target": "#editPersonnelModal",
                                "data-firstname": person.firstName,
                                "data-lastname": person.lastName,
                                "data-email": person.email
                            })
                            .html('<i class="fa-solid fa-pencil fa-fw"></i>');
                        
                        var deleteButton = $("<button>").addClass("btn btn-primary btn-sm deletePersonnelBtn text-end")
                            .html('<i class="fa-solid fa-trash fa-fw"></i>');
                        
                        // Fetch ID for the current person
                        getIDByEmail(person.firstName, person.lastName, person.email)
                            .then(function(result) {
                                var id = result.id; // Retrieve the ID from the response
                                deleteButton.attr("data-id", id); // Set the data-id attribute for the delete button
                                deleteButton.on("click", function() {
                                    handleDelete(id, person.firstName, person.lastName, person.email);
                                });
                            })
                            .catch(function(error) {
                                console.error("Error fetching ID for personnel:", error);
                            });

                        row.append($("<td>").addClass('text-end').append(editButton, deleteButton));
                        table.append(row);
                    })
                    .catch(function(error) {
                        console.error("Error fetching ID for personnel:", error);
                    });
            });
        } else {
            table.append('<tr><td colspan="3">No personnel data available</td></tr>');
        }
    };

    // Refresh personnel table on page load
    refreshPersonnelTable();


    // Event listener for showing edit personnel modal
    $("#editPersonnelModal").on("show.bs.modal", function (e) {
        var firstName = $(e.relatedTarget).data("firstname");
        var lastName = $(e.relatedTarget).data("lastname");
        var email = $(e.relatedTarget).data("email");

        // Retrieve the employee's ID using the email, first name, and last name
        getIDByEmail(firstName, lastName, email)
            .then(function(result) {
                var id = result.id; // Retrieve the ID from the response
                console.log("Employee ID:", id); // Log the retrieved ID to the console

                // Use the retrieved ID to fetch personnel details
                $.ajax({
                    url: "libs/php/getPersonnelByID.php",
                    type: "GET",
                    dataType: "json",
                    data: { id: id },
                    success: function (result) {
                        var personnel = result.data.personnel[0];
                        if (personnel) {
                            // Populate the modal fields with the retrieved employee data
                            $("#editPersonnelEmployeeID").val(personnel.id);
                            $("#editPersonnelFirstName").val(personnel.firstName);
                            $("#editPersonnelLastName").val(personnel.lastName);
                            $("#editPersonnelJobTitle").val(personnel.jobTitle);
                            $("#editPersonnelEmailAddress").val(personnel.email);
                            // Populate the department dropdown
                            $("#editPersonnelDepartment").empty();
                            $.each(result.data.department, function () {
                                $("#editPersonnelDepartment").append($("<option>", { value: this.id, text: this.name }));
                            });
                            $("#editPersonnelDepartment").val(personnel.departmentID);
                            
                            // Set original values for comparison
                            $("#editPersonnelFirstName").data("original", personnel.firstName);
                            $("#editPersonnelLastName").data("original", personnel.lastName);
                            $("#editPersonnelJobTitle").data("original", personnel.jobTitle);
                            $("#editPersonnelEmailAddress").data("original", personnel.email);
                            $("#editPersonnelDepartment").data("original", personnel.departmentID);
                            
                            // Listen for changes to input fields
                            $("#editPersonnelFirstName, #editPersonnelLastName, #editPersonnelJobTitle, #editPersonnelEmailAddress, #editPersonnelDepartment").on("input", function() {
                                $(this).data("changed", true);
                            });
                        } else {
                            $("#editPersonnelModal .modal-title").text("Error: Personnel data not found");
                        }
                    },
                    error: function (jqXHR, textStatus, errorThrown) {
                        console.error("Error retrieving personnel data:", textStatus, errorThrown);
                        $("#editPersonnelModal .modal-title").text("Error retrieving data");
                    }
                });
            })
            .catch(function(error) {
                console.error("Error retrieving employee ID:", error);
                $("#editPersonnelModal .modal-title").text("Error retrieving data");
            });
    });

    // Event listener for form submission
    $("#editPersonnelForm").on("submit", function (e) {
        e.preventDefault();
        
        // Gather the updated information
        var id = $("#editPersonnelEmployeeID").val();
        var firstName = $("#editPersonnelFirstName").val();
        var lastName = $("#editPersonnelLastName").val();
        var jobTitle = $("#editPersonnelJobTitle").val();
        var email = $("#editPersonnelEmailAddress").val();
        var departmentID = $("#editPersonnelDepartment").val();
        
        // Check if any changes were made
        var changesMade = $("#editPersonnelFirstName").data("changed") || 
                        $("#editPersonnelLastName").data("changed") || 
                        $("#editPersonnelJobTitle").data("changed") || 
                        $("#editPersonnelEmailAddress").data("changed") || 
                        $("#editPersonnelDepartment").data("changed");
        
        if (!changesMade) {
            // Show toast notification for no changes made
            Toastify({
                text: "No changes made",
                duration: 3000, // 3 seconds
                gravity: "top", // Displayed at the top
                position: "center", // Positioned to the right
                backgroundColor: "linear-gradient(to right, #007bff, #00bfff)",
            }).showToast();
        } else {
            // Send the updated information to the updatePersonnel.php file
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
                success: function (result) {
                    if (result.status.code === 200) {
                        // Personnel record updated successfully
                        console.log("Personnel record updated successfully");

                        // Close the edit personnel modal
                        $("#editPersonnelModal").modal("hide");

                        // Show toast notification for account updated
                        Toastify({
                            text: "Account updated",
                            duration: 3000, // 3 seconds
                            gravity: "top", // Displayed at the top
                            position: "center", // Positioned to the right
                            backgroundColor: "linear-gradient(to right, #00b09b, #96c93d)",
                        }).showToast();

                        // Fetch the updated data and refresh the table
                        refreshPersonnelTable();
                    } else {
                        // Error updating personnel record
                        console.error("Error updating personnel record:", result.status.message);
                    }
                },

                error: function (jqXHR, textStatus, errorThrown) {
                    console.error("Error updating personnel record:", textStatus, errorThrown);
                }
            });
        }
        // Reset changes made flag
        $("#editPersonnelFirstName, #editPersonnelLastName, #editPersonnelJobTitle, #editPersonnelEmailAddress, #editPersonnelDepartment").data("changed", false);
        // Prevent form submission
        return false;
    });

    // Function to get ID by email, first name, and last name
    function getIDByEmail(firstName, lastName, email) {
        return $.ajax({
            url: "libs/php/getIDByEmail.php",
            type: "GET",
            dataType: "json",
            data: { firstName: firstName, lastName: lastName, email: email }
        });
    };

    // Function to handle delete operation
    function handleDelete(id, firstName, lastName, email) {
        // Show confirmation modal
        $('#confirmationModal').modal('show');

        // Event listener for delete button click
        $('#confirmDeleteBtn').click(function() {
            // Call deletePersonnel function if user confirms
            deletePersonnel(id, firstName, lastName, email);

            // Hide modal after delete
            $('#confirmationModal').modal('hide');

            // Remove event listener to prevent memory leaks
            $('#confirmDeleteBtn').off('click');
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






    $("#searchInp").on("input", function () {
        var query = $(this).val().toLowerCase().trim(); // Get the search query and convert to lowercase

        // Check which tab is currently active
        if ($("#departmentsBtn").hasClass("active")) {
            var query = $(this).val().toLowerCase().trim(); // Get the search query and convert to lowercase
            var selectedLocationId = $("#departmentLocationFilterSelect").val();

            // If the location filter is not set to 'All Locations', filter by location first
            if (selectedLocationId !== "all") {
                filterDepartmentsByLocationAndSearch(selectedLocationId, query);
            } else {
                // If the location filter is set to 'All Locations', filter by search query only
                filterDepartmentsBySearch(query);
            }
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
        }
        
    });

    // Event listener for filter button
    $("#filterBtn").click(function () {
        // Check which tab is currently active
        if ($("#departmentsBtn").hasClass("active")){
            // Open filter modal
            $('#filterDepartmentsModal').modal('show');

            // Event listener for location filter change in the departments filter modal
            $("#departmentLocationFilterSelect").change(function() {
                var selectedLocationId = $(this).val();
                console.log('selectedLocationId: ' + selectedLocationId);
                console.log('selectedLocationId type: ' + typeof selectedLocationId);
                filterDepartmentsByLocation(selectedLocationId);
            });


        } else if ($("#locationsBtn").hasClass("active")) {
            Toastify({
                text: "No Location filter options!",
                duration: 3000,
                gravity: "top",
                position: "center",
                backgroundColor: "red",
            }).showToast();
        } else {
            // Open filter modal
            $('#filterModal').modal('show');

            $("#departmentFilterSelect").change(function () {
                var departmentFilter = $(this).val().toLowerCase();
                filterByDepartment(departmentFilter);
            });
        
            // Event listener for location filter change
            $("#locationFilterSelect").change(function () {
                var locationFilter = $(this).find(":selected").text().toLowerCase(); // Get the text of the selected option
                console.log('locationFilter: '+ locationFilter);
                filterByLocation(locationFilter);
            });
        };   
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
                    // Populate dropdown with location options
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

    function filterDepartmentsByLocation(selectedLocationId) {
        var searchInput = $("#searchInp").val().toLowerCase().trim();
    
        // Hide all departments initially
        $("#departmentsTableBody tr").hide();
    
        // Show departments with the selected location and match the search input
        $("#departmentsTableBody tr").each(function() {
            var departmentRow = $(this);
            var locationId = departmentRow.data("location-id");
            var departmentName = departmentRow.find("td:first-child").text().toLowerCase();
    
            if (selectedLocationId === "all" || selectedLocationId === locationId.toString()) {
                if (departmentName.includes(searchInput)) {
                    departmentRow.show();
                }
            }
        });
    };

    function filterDepartmentsByLocationAndSearch(selectedLocationId, query) {
        $("#departmentsTableBody tr").each(function () {
            var departmentRow = $(this);
            var locationId = departmentRow.data("location-id");
            var departmentName = departmentRow.find("td:first-child").text().toLowerCase();
    
            if (selectedLocationId === locationId.toString() && departmentName.includes(query)) {
                departmentRow.show();
            } else {
                departmentRow.hide();
            }
        });
    };
    
    function filterDepartmentsBySearch(query) {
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
        } else if ($("#locationsBtn").hasClass("active")) {
            $("#addLocationModal").modal("show");
        } else {
            // Open add personnel modal
            $("#addPersonnelModal").modal("show");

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
        }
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
        // Show preloader animation
        $('#main-pre-load').removeClass('fadeOut');

        // Set placeholder for search input
        $("#searchInp").attr("placeholder", "Search by department");
        $("#searchInp").val("");
    
        $.ajax({
            url: "libs/php/getAllDepartments.php",
            type: "GET",
            dataType: "json",
            success: function(response) {
                console.log("Departments:", response.data); // Log departments
                if (response.status.code === "200") {
                    // Clear existing table rows
                    $("#departmentsTableBody").empty();
                    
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
    
                                departments.forEach(function(department) {
                                    var departmentID = department.id;
                                    var departmentName = department.name;
                                    var locationName = locationsMap[department.locationID];
                                    var iconHTML = '<i class="fa-solid fa-user-group" style="color: #056dbd;"></i>'; // Font Awesome icon for personnel count
                                
                                    // Creating edit and delete buttons
                                    var editButton = $("<button>").addClass("btn btn-primary btn-sm text-end editDepartmentButton text-end")
                                                        .html('<i class="fa-solid fa-pencil fa-fw"></i>');
                                
                                    var deleteButton = $("<button>").addClass("btn btn-primary btn-sm deleteDepartmentBtn text-end")
                                                        .html('<i class="fa-solid fa-trash fa-fw"></i>');
                                
                                    // Creating a row for the department
                                    var row = $("<tr>").attr("data-department-id", departmentID).attr("data-location-id", department.locationID);
                                    row.append($("<td>").text(departmentName));
                                    row.append($("<td>").text(locationName));
                                    row.append($("<td>").html(iconHTML));
                                
                                    // Appending buttons to the row
                                    row.append($("<td>").addClass("text-end").append(editButton).append(deleteButton));
                                
                                    // Appending the row to the departments table
                                    $("#departmentsTableBody").append(row);
                                
                                    // Call the function to get personnel count
                                    getPersonnelCount(departmentID, departmentName, locationName, iconHTML);
                                });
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
                // Hide preloader animation
                $('#main-pre-load').addClass('fadeOut');
            },
            error: function(xhr, status, error) {
                console.error("Error fetching departments:", error);
            }
        });
    };
    
    function getPersonnelCount(departmentID, departmentName, locationName, iconHTML) {
        $.ajax({
            url: "libs/php/SearchAll.php",
            type: "GET",
            data: { txt: departmentName },
            dataType: "json",
            success: function(response) {
                if (response.status.code === "200") {
                    var personnelCount = response.data.found.length;
                    var departmentRow = $("#departmentsTableBody").find('td:contains("' + departmentName + '")').closest('tr');
                    if (departmentRow.length > 0) {
                        departmentRow.find('td:eq(2)').html(personnelCount + iconHTML);
                    }
                } else {
                    console.error("Failed to fetch personnel count:", response.status.description);
                }
            },
            error: function(xhr, status, error) {
                console.error("Error fetching personnel count:", error);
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

    // Function to handle click event for "Edit Department" button
    $(document).on("click", ".editDepartmentButton", function() {
        // Get the department name and location ID from the corresponding table row
        var departmentName = $(this).closest("tr").find("td:first").text();
        var locationName = $(this).closest("tr").find("td:eq(1)").text();

        // Set the department name and location in the modal form
        $("#editDepartmentName").val(departmentName);
        $("#originalDepartmentName").val(departmentName); // Store the original department name
        $("#originalLocationName").val(locationName); // Store the original location name

        // Assuming you have a function to populate location options dynamically
        populateLocationOptions("#editDepartmentLocation", locationName);

        // Show the modal
        $("#editDepartmentsModal").modal("show");
    });

    // Function to handle click event for "Edit Location" button
    $(document).on("click", ".editLocationButton", function() {
        // Get the original location name and ID from the data attributes of the button
        var ogLocationName = $(this).closest("tr").find("td:first").text();
        var ogLocationId = $(this).closest("tr").data("location-id");
        console.log('ogLocationName: ' + ogLocationName + ' ogLocationId: ' + ogLocationId);
        console.log('type of ogLocationName: ' + typeof(ogLocationName) + ' type of ogLocationId: ' + typeof(ogLocationId));
        //results logged: 'type of ogLocationName: string type of ogLocationId: number'


        // Set the original location name and ID as the values of the hidden inputs in the edit location modal
        $("#ogLocationName").val(ogLocationName);
        $("#ogLocationID").val(ogLocationId);
        $("#editLocationName").val(ogLocationName);

        // Show the edit location modal
        $("#editLocationModal").modal("show");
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


   // Function to handle form submission inside the modal
    $(document).on("submit", "#editDepartmentForm", function(event) {
        event.preventDefault(); // Prevent default form submission behavior

        // Extract the original department name and location name from hidden inputs
        var originalDepartmentName = $("#originalDepartmentName").val();
        var originalLocationName = $("#originalLocationName").val();
        var updatedDepartmentName = $("#editDepartmentName").val(); // Extract the updated department name
        var updatedLocationName = $("#editDepartmentLocation").val(); // Extract the updated location name

        // Fetch the original location ID based on its name
        $.ajax({
            url: "libs/php/getAllLocations.php",
            type: "GET",
            dataType: "json",
            success: function(response) {
                if (response.status.code === 200) {
                    var locations = response.data;
                    var originalLocationID;

                    // Find the ID of the original location
                    locations.forEach(function(location) {
                        if (location.name === originalLocationName) {
                            originalLocationID = location.id;
                        }
                    });

                    if (originalLocationID) {
                        // Fetch the updated location ID based on its name
                        $.ajax({
                            url: "libs/php/getAllLocations.php",
                            type: "GET",
                            dataType: "json",
                            success: function(response) {
                                if (response.status.code === 200) {
                                    var locations = response.data;
                                    var updatedLocationID;

                                    // Find the ID of the updated location
                                    locations.forEach(function(location) {
                                        if (location.name === updatedLocationName) {
                                            updatedLocationID = location.id;
                                        }
                                    });

                                    if (updatedLocationID) {
                                        // Fetch department ID based on original department name
                                        $.ajax({
                                            url: "libs/php/getAllDepartments.php",
                                            type: "GET",
                                            dataType: "json",
                                            success: function(response) {
                                                if (response.status.code === "200") {
                                                    var departments = response.data;
                                                    var originalDepartmentID;

                                                    // Find the ID of the original department
                                                    departments.forEach(function(department) {
                                                        if (department.name === originalDepartmentName) {
                                                            originalDepartmentID = department.id;
                                                        }
                                                    });

                                                    if (originalDepartmentID) {
                                                        // Log the data being sent to updateDepartmentDetails
                                                        console.log("Original Department ID:", originalDepartmentID);
                                                        console.log("Original Department Name:", originalDepartmentName);
                                                        console.log("Original Location Name:", originalLocationName);
                                                        console.log("Original Location ID:", originalLocationID);
                                                        console.log("Updated Department Name:", updatedDepartmentName);
                                                        console.log("Updated Location Name:", updatedLocationName);
                                                        console.log("Updated Location ID:", updatedLocationID);

                                                        // Department ID found, now update department details
                                                        updateDepartmentDetails(originalDepartmentID, originalDepartmentName, originalLocationID, updatedDepartmentName, updatedLocationID);
                                                    } else {
                                                        console.error("Department ID not found for department:", originalDepartmentName);
                                                    }
                                                } else {
                                                    console.error("Failed to fetch departments:", response.status.description);
                                                }
                                            },
                                            error: function(xhr, status, error) {
                                                console.error("Error fetching departments:", error);
                                            }
                                        });
                                    } else {
                                        console.error("Updated location ID not found for location:", updatedLocationName);
                                    }
                                } else {
                                    console.error("Failed to fetch locations:", response.status.description);
                                }
                            },
                            error: function(xhr, status, error) {
                                console.error("Error fetching locations:", error);
                            }
                        });
                    } else {
                        console.error("Original location ID not found for location:", originalLocationName);
                    }
                } else {
                    console.error("Failed to fetch locations:", response.status.description);
                }
            },
            error: function(xhr, status, error) {
                console.error("Error fetching locations:", error);
            }
        });

        // Close the modal
        $("#editDepartmentsModal").modal("hide");
    });

    // Event listener for delete buttons with class .deleteDepartmentBtn
    $(document).on("click", ".deleteDepartmentBtn", function() {
        // Retrieve the department ID associated with the row
        var departmentID = $(this).closest("tr").attr("data-department-id");
        console.log('DepartmentID: ' + departmentID);

        // Show the confirmation modal
        $('#departmentsConfirmationModal').modal('show');

        // Store the department ID in a data attribute of the delete button within the modal
        $('#DepartmentsConfirmDeleteBtn').data('department-id', departmentID);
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


    function updateDepartmentDetails(originalDepartmentID, originalDepartmentName, originalLocationID, updatedDepartmentName, updatedLocationID) {
        // Log the data being sent in the AJAX request for debugging
        console.log("Sending update request with data:", { 
            originalDepartmentID: originalDepartmentID, 
            originalDepartmentName: originalDepartmentName, 
            originalLocationID: originalLocationID,
            updatedDepartmentName: updatedDepartmentName,
            updatedLocationID: updatedLocationID 
        });

        // Assuming you have an AJAX call to update the department details
        // Here you can send the updated data to the server to perform the update operation
        $.ajax({
            url: "libs/php/updateDepartment.php",
            type: "POST",
            data: {
                originalID: originalDepartmentID,
                originalName: originalDepartmentName,
                originalLocationID: originalLocationID,
                updatedName: updatedDepartmentName,
                updatedLocationID: updatedLocationID
            },
            dataType: "json",
            success: function(response) {
                // Handle success response
                if (response.status === "success") {
                    // Update UI or perform any other action upon successful update
                    console.log("Department details updated successfully!");

                    // Personnel added successfully
                    Toastify({
                        text: "Department details updated!",
                        duration: 3000, // 3 seconds
                        gravity: "top", // Displayed at the top
                        position: "center", // Positioned to the center
                        backgroundColor: "linear-gradient(to right, #00b09b, #96c93d)", // Green background
                    }).showToast();
                    // Reload personnel and departments tables
                    refreshPersonnelTable();
                    populateDepartmentsTable();
                } else {
                    // Handle error
                    console.error("Error updating department details:", response.message);
                }
            },
            error: function(xhr, status, error) {
                // Handle error
                console.error("Error updating department details:", error);
            }
        });
    };




    
    // LOCATIONS




    $("#locationsBtn").click(function () {
        // Refresh location table
        populateLocationsTable();
    });

    function populateLocationsTable() {
        // Show preloader animation
        $('#main-pre-load').removeClass('fadeOut');
    
        // Set placeholder for search input
        $("#searchInp").attr("placeholder", "Search by location");
        $("#searchInp").val("");
    
        $.ajax({
            url: "libs/php/getAllLocations.php",
            type: "GET",
            dataType: "json",
            success: function(response) {
                console.log("Locations:", response.data); // Log locations
                if (response.status.code === 200) {
                    // Clear existing table rows
                    $("#locationsTableBody").empty();
    
                    // Sort locations alphabetically by name
                    var locations = response.data.sort((a, b) => a.name.localeCompare(b.name));
    
                    locations.forEach(function(location) {
                        var locationID = location.id;
                        var locationName = location.name;
                        var iconHTML = '<i class="fa-solid fa-map-location-dot" style="color: #056dbd;"></i>'; // Font Awesome icon for location
                        console.log('locationID: ' + locationID + ' locationName: '+ locationName);
                        console.log('type of locationID: ' + typeof(locationID) + ' type of locationName: '+ typeof(locationName));
                        //results logged: type of locationID: string type of locationName: string

                        // Creating edit and delete buttons
                        var editButton = $("<button>").addClass("btn btn-primary btn-sm text-end editLocationButton text-end")
                                            .html('<i class="fa-solid fa-pencil fa-fw"></i>');
    
                        var deleteButton = $("<button>").addClass("btn btn-primary btn-sm deleteLocationBtn text-end")
                                            .html('<i class="fa-solid fa-trash fa-fw"></i>');
    
                        // Creating a row for the location
                        var row = $("<tr>").attr("data-location-id", locationID);
                        row.append($("<td>").text(locationName));
                        row.append($("<td>").html(iconHTML));
    
                        // Appending buttons to the row
                        row.append($("<td>").addClass("text-end").append(editButton).append(deleteButton));
    
                        // Appending the row to the locations table
                        $("#locationsTableBody").append(row);
                    });
                } else {
                    console.error("Failed to fetch locations:", response.status.description);
                }
    
                // Hide preloader animation
                $('#main-pre-load').addClass('fadeOut');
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

    // Attach event handler to a static parent element
    $("#locationsTableBody").on("click", ".deleteLocationBtn", function() {
        var locationID = $(this).closest("tr").attr("data-location-id");
        $("#locationConfirmDeleteBtn").data("location-id", locationID);
        $("#locationConfirmationModal").modal("show");
    });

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
                    populateLocationsTable() // Refresh the locations list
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