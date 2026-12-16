const API = "/api/flights";

const form = document.getElementById("flight-form");
const message = document.getElementById("message");
const flightsList = document.getElementById("flights-list");
const listMessage = document.getElementById("list-message");

const formTitle = document.getElementById("form-title");
const submitBtn = document.getElementById("submit-btn");
const cancelBtn = document.getElementById("cancel-btn");

let editingId = null;



async function loadFlights() {

    listMessage.textContent = "Loading flights...";

    try {

        const response = await fetch(API);

        if (!response.ok) {
            throw new Error("Could not load flights.");
        }

        const flights = await response.json();

        flightsList.innerHTML = "";

        if (flights.length === 0) {
            listMessage.textContent = "No flights available.";
            return;
        }

        listMessage.textContent = "";

        flights.forEach(function(flight) {

            const card = document.createElement("div");
            card.className = "flight-card";

            const title = document.createElement("h3");
            title.textContent =
                flight.flightNumber + " - " + flight.airline;

            const route = document.createElement("p");
            route.textContent =
                flight.origin + " → " + flight.destination;

            const date = document.createElement("p");
            date.textContent =
                "Departure Date: " + flight.departureDate;

            const price = document.createElement("p");
            price.textContent = "Price: " + flight.price;

            const seats = document.createElement("p");
            seats.textContent =
                "Available Seats: " + flight.seatsAvailable;



            const editBtn = document.createElement("button");

            editBtn.textContent = "Edit";
            editBtn.className = "btn btn--ghost";

            editBtn.addEventListener("click", function() {
                editFlight(flight);
            });


            const deleteBtn = document.createElement("button");

            deleteBtn.textContent = "Delete";
            deleteBtn.className = "btn btn--ghost";

            deleteBtn.style.color = "#e74c3c";

            deleteBtn.addEventListener("click", function() {
                deleteFlight(flight._id);
            });



            const actions = document.createElement("div");

            actions.className = "booking-actions";

            actions.appendChild(editBtn);
            actions.appendChild(deleteBtn);



            card.appendChild(title);
            card.appendChild(route);
            card.appendChild(date);
            card.appendChild(price);
            card.appendChild(seats);
            card.appendChild(actions);

            flightsList.appendChild(card);

        });

    } catch (error) {

        listMessage.textContent = error.message;

    }

}



form.addEventListener("submit", async function(event) {

    event.preventDefault();

    const flight = {

        flightNumber: document.getElementById("flightNumber").value,

        airline: document.getElementById("airline").value,

        origin: document.getElementById("origin").value,

        destination: document.getElementById("destination").value,

        departureDate: document.getElementById("departureDate").value,

        departureTime: document.getElementById("departureTime").value,

        arrivalTime: document.getElementById("arrivalTime").value,

        price: Number(document.getElementById("price").value),

        seatsAvailable: Number(document.getElementById("seatsAvailable").value),

        image: document.getElementById("image").value

    };

    let url = API;
    let method = "POST";

    if (editingId !== null) {

        url = API + "/" + editingId;
        method = "PUT";

    }

    try {

        const response = await fetch(url, {

            method: method,

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify(flight)

        });

        if (!response.ok) {
            throw new Error("Could not save flight.");
        }

        if (editingId !== null) {

            message.textContent = "Flight updated successfully!";

        } else {

            message.textContent = "Flight added successfully!";

        }

        message.style.color = "green";

        resetForm();

        loadFlights();

    } catch (error) {

        message.textContent = error.message;
        message.style.color = "red";

    }

});



function editFlight(flight) {

    editingId = flight._id;

    document.getElementById("flightNumber").value =
        flight.flightNumber;

    document.getElementById("airline").value =
        flight.airline;

    document.getElementById("origin").value =
        flight.origin;

    document.getElementById("destination").value =
        flight.destination;

    document.getElementById("departureDate").value =
        flight.departureDate.slice(0, 10);

    document.getElementById("departureTime").value =
        flight.departureTime;

    document.getElementById("arrivalTime").value =
        flight.arrivalTime;

    document.getElementById("price").value =
        flight.price;

    document.getElementById("seatsAvailable").value =
        flight.seatsAvailable;

    document.getElementById("image").value =
        flight.image || "";

    formTitle.textContent = "Edit Flight";

    submitBtn.textContent = "Update Flight";

    cancelBtn.hidden = false;

    message.textContent = "";

    form.scrollIntoView({ behavior: "smooth" });

}



async function deleteFlight(id) {

    const confirmed = confirm(
        "Are you sure you want to delete this flight?"
    );

    if (!confirmed) {
        return;
    }

    try {

        const response = await fetch(API + "/" + id, {

            method: "DELETE"

        });

        if (!response.ok) {
            throw new Error("Could not delete flight.");
        }

        if (editingId === id) {
            resetForm();
        }

        listMessage.textContent = "Flight deleted successfully!";
        listMessage.style.color = "green";

        await loadFlights();

        listMessage.textContent = "Flight deleted successfully!";

    } catch (error) {

        listMessage.textContent = error.message;
        listMessage.style.color = "red";

    }

}



function resetForm() {

    editingId = null;

    form.reset();

    formTitle.textContent = "Add New Flight";

    submitBtn.textContent = "Add Flight";

    cancelBtn.hidden = true;

}



cancelBtn.addEventListener("click", function() {

    resetForm();

    message.textContent = "";

});


loadFlights();
