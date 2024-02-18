$(document).ready(function () {
    
    $(window).on('load', function() {
        // Hide the preloader
        $('#main-pre-load').addClass('fadeOut');
    });


    // SEARCH INPUT




    // Event listener for search input changes
    $("#searchInp").on("input", function () {
        var searchQuery = $(this).val().toLowerCase();
        filterPersonnelTable(searchQuery);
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
    }

    $('#main-pre-load').removeClass('fadeOut');
    // Function to populate personnel table
    function populatePersonnelTable(data) {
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
    }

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
    }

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
    }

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
    }




    // REFRESH BUTTON





    // Event listener for refresh button
    $("#refreshBtn").click(function () {
        refreshPersonnelTable();
        populateDepartmentsTable();
    });




    // FILTER BUTTON





    // Event listener for filter button
    $("#filterBtn").click(function () {
        // Open filter modal
        $('#filterModal').modal('show');
    });

    // Event listener for filter modal options
    $("input[name='filterOption']").change(function () {
        var option = $(this).val(); // Get the value of the selected radio option
        var searchQuery = $("#searchInp").val(); // Get the current search query

        if (option === "personnel") {
            // Filter by personnel
            $("#searchInp").attr("placeholder", "Search by name");
            filterPersonnelTable(searchQuery);
        } else if (option === "departments") {
            // Filter by departments
            $("#searchInp").attr("placeholder", "Search by department");
            filterPersonnelTable(searchQuery);
        }
    });

  // Function to filter the personnel table based on search query
    function filterPersonnelTable(query) {
        query = query.toLowerCase();
        var filterOption = $("input[name='filterOption']:checked").val(); // Get the value of the selected radio option

        $("#personnelTableBody tr").each(function () {
            var row = $(this);
            var matchFound = false;

            // Check the appropriate columns based on the selected filter option
            if (filterOption === "personnel") {
                // Filter by name only
                var name = row.find("td:nth-child(1)").text().toLowerCase(); // Assuming name is in the first column

                if (name.includes(query)) {
                    matchFound = true;
                }
            } else if (filterOption === "departments") {
                // Filter by department only
                var department = row.find("td:nth-child(2)").text().toLowerCase(); // Assuming department is in the second column

                if (department.includes(query)) {
                    matchFound = true;
                }
            }

            if (matchFound) {
                row.show();
            } else {
                row.hide();
            }
        });
    }




    // ADD BUTTON




    // Event listener for add button
    $("#addBtn").click(function () {
        // Open add modal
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
        $("#addPersonnelDepartment").val(""); // Assuming departmentID is selected from a dropdown
    });







    // DEPARTMENTS






    // Function to populate departments table
    function populateDepartmentsTable() {
        // Show preloader animation
        $('#main-pre-load').removeClass('fadeOut');

        $.ajax({
            url: "libs/php/getAllDepartments.php",
            type: "GET",
            dataType: "json",
            success: function(response) {
                if (response.status.code === "200") {
                    // Clear existing table rows
                    $("#departmentsTableBody").empty();
                    
                    // Sort departments alphabetically by name
                    var departments = response.data.sort((a, b) => a.name.localeCompare(b.name));

                    departments.forEach(function(department) {
                        var departmentID = department.id;
                        var departmentName = department.name;
                        var locationID = department.locationID;
                        var iconHTML = '<i class="fa-solid fa-user-group" style="color: #056dbd;"></i>'; // Font Awesome icon for personnel count
                        getLocationName(locationID, departmentName, iconHTML);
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
    }

    

    function getPersonnelCount(departmentID, departmentName, locationName, iconHTML) {
        $.ajax({
            url: "libs/php/SearchAll.php",
            type: "GET",
            data: { txt: departmentName },
            dataType: "json",
            success: function(response) {
                if (response.status.code === "200") {
                    var personnelCount = response.data.found.length;
                    var row = $("<tr>");
                    row.append($("<td>").text(departmentName));
                    row.append($("<td>").text(locationName));
                    row.append($("<td>").html(personnelCount + iconHTML));
                    
                    // Add info, edit, and delete buttons
                    var infoButton = $("<button>").addClass("btn btn-primary btn-sm deletePersonnelBtn text-end").attr("data-department-id", departmentID).html('<i class="fa-solid fa-info"></i>');
                    var editButton = $("<button>").addClass("btn btn-primary btn-sm text-end editDepartmentBtn")
                        .attr({
                            "type": "button",
                            "data-bs-toggle": "modal",
                            "data-bs-target": "#editDepartmentsModal",
                            "data-department-id": departmentID,
                            "data-department-name": departmentName // Add department name as data attribute
                        })
                        .html('<i class="fa-solid fa-pencil fa-fw"></i>');
                    var deleteButton = $("<button>").addClass("btn btn-primary btn-sm deletePersonnelBtn text-end").attr("data-department-id", departmentID).html('<i class="fa-solid fa-trash fa-fw"></i>');
                    
                    var buttonColumn = $("<td>");
                    buttonColumn.append(infoButton, editButton, deleteButton);
                    
                    row.append(buttonColumn);
                    
                    $("#departmentsTableBody").append(row);
                } else {
                    console.error("Failed to fetch personnel count:", response.status.description);
                }
            },
            error: function(xhr, status, error) {
                console.error("Error fetching personnel count:", error);
            }
        });
    
        // Modal handling for edit button
$(document).on("click", ".editDepartmentBtn", function() {
    var departmentID = $(this).attr("data-department-id");
    var departmentName = $(this).data("department-name"); // Retrieve department name from data attribute
    $("#editDepartmentID").val(departmentID); // Set department ID in modal input
    $("#editDepartmentName").val(departmentName); // Set department name in modal input

    // Fetch all locations and populate the select dropdown
    $.ajax({
        url: "libs/php/getAllDepartments.php",
        type: "GET",
        dataType: "json",
        success: function(response) {
            if (response.status.code === "200") {
                var locations = response.data;
                var locationSelect = $("#editDepartmentLocation");
                locationSelect.empty(); // Clear existing options

                // Populate dropdown with locations
                locations.forEach(function(location) {
                    var option = $("<option>").text(location.name).attr("value", location.locationID);
                    locationSelect.append(option);
                });

                // Set initial value to the current department location
                var currentLocationID = $(this).data("department-location");
                locationSelect.val(currentLocationID);
            } else {
                console.error("Failed to fetch locations:", response.status.description);
            }
        },
        error: function(xhr, status, error) {
            console.error("Error fetching locations:", error);
        }
    });
});

    }
    
    

    // Call the function to populate departments table when the departments button is clicked
    $("#departmentsBtn").click(function() {
        populateDepartmentsTable();
    });








    // LOCATIONS




    $("#locationsBtn").click(function () {
        // Refresh department or location table
    });

    // Function to get location name from locationID
    function getLocationName(locationID, departmentName, iconHTML) {
        $.ajax({
            url: "libs/php/SearchAll.php",
            type: "GET",
            data: { txt: departmentName },
            dataType: "json",
            success: function(response) {
                if (response.status.code === "200") {
                    var locationName = response.data.found[0].locationName;
                    getPersonnelCount(locationID, departmentName, locationName, iconHTML);
                } else {
                    console.error("Failed to fetch location name:", response.status.description);
                }
            },
            error: function(xhr, status, error) {
                console.error("Error fetching location name:", error);
            }
        });
    }

    
});