$("#searchInp").on("keyup", function () {
    var searchText = $(this).val().toLowerCase();
    // Perform filtering or searching logic here based on the searchText value
    // For example, you can filter the table rows based on the search text and hide/show them accordingly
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

$(document).ready(function () {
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

    // Event listener for refresh button
    $("#refreshBtn").click(function () {
        refreshPersonnelTable();
    });

    // Event listener for filter button
    $("#filterBtn").click(function () {
        // Open filter modal
    });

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

    // Event listeners for tab buttons
    $("#personnelBtn").click(function () {
        refreshPersonnelTable();
    });

    $("#departmentsBtn, #locationsBtn").click(function () {
        // Refresh department or location table
    });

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

    // Event listener for form submission
    $("#addPersonnelForm").submit(function (event) {
        // Prevent the default form submission
        event.preventDefault();
        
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
                    alert(response.message);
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

});


$(window).on('load', function() {
    // Hide the preloader
    $('#main-pre-load').addClass('fadeOut');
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

