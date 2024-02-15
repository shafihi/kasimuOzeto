$("#searchInp").on("keyup", function () {
    var searchText = $(this).val().toLowerCase(); // Get the value of the search input and convert it to lowercase
    // Perform filtering or searching logic here based on the searchText value
    // For example, you can filter the table rows based on the search text and hide/show them accordingly
});

$(document).ready(function () {
    // Function to refresh personnel table
    function refreshPersonnelTable() {
        $.ajax({
            url: "libs/php/getAll.php",
            type: "GET",
            dataType: "json",
            success: function (result) {
                populatePersonnelTable(result.data);
            },
            error: function (jqXHR, textStatus, errorThrown) {
                console.error("Error refreshing personnel table:", textStatus, errorThrown);
            }
        });
    }

    // Function to populate personnel table
    function populatePersonnelTable(data) {
        var table = $("#personnelTableBody");
        table.empty();
        if (data.length > 0) {
            data.forEach(function (person) {
                var row = $("<tr>");
                row.append($("<td>").text(person.lastName + ", " + person.firstName));
                row.append($("<td>").text(person.department));
                row.append($("<td>").text(person.location));
                row.append($("<td>").text(person.email));
                row.append($("<td class='text-end'>").html('<button type="button" class="btn btn-primary btn-sm text-end" data-bs-toggle="modal" data-bs-target="#editPersonnelModal" data-id="' + person.id + '"><i class="fa-solid fa-pencil fa-fw"></i></button> <button type="button" class="btn btn-primary btn-sm deletePersonnelBtn text-end" data-id="' + person.id + '"><i class="fa-solid fa-trash fa-fw"></i></button>'));
                table.append(row);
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
        var id = $(e.relatedTarget).attr("data-id");
        $.ajax({
            url: "libs/php/getPersonnelByID.php",
            type: "POST",
            dataType: "json",
            data: { id: id },
            success: function (result) {
                if (result.status.code === 200) {
                    var personnel = result.data.personnel[0];
                    if (personnel) {
                        $("#editPersonnelEmployeeID").val(personnel.id);
                        $("#editPersonnelFirstName").val(personnel.firstName);
                        $("#editPersonnelLastName").val(personnel.lastName);
                        $("#editPersonnelJobTitle").val(personnel.jobTitle);
                        $("#editPersonnelEmailAddress").val(personnel.email);
                        $("#editPersonnelDepartment").html("");
                        $.each(result.data.department, function () {
                            $("#editPersonnelDepartment").append($("<option>", { value: this.id, text: this.name }));
                        });
                        $("#editPersonnelDepartment").val(personnel.departmentID);
                    } else {
                        $("#editPersonnelModal .modal-title").text("Error: Personnel data not found");
                    }
                } else {
                    $("#editPersonnelModal .modal-title").text("Error retrieving data");
                }
            },
            error: function (jqXHR, textStatus, errorThrown) {
                console.error("Error retrieving personnel data:", textStatus, errorThrown);
                $("#editPersonnelModal .modal-title").text("Error retrieving data");
            }
        });
    });

    // Event listener for form submission
    $("#editPersonnelForm").on("submit", function (e) {
        e.preventDefault();
        // AJAX call to save form data
    });
});
