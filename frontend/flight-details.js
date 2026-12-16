const params = new URLSearchParams(window.location.search);

const flightId = params.get("id");

const message = document.getElementById("message");

const bookingForm = document.getElementById("booking-form");

const bookingMessage = document.getElementById("booking-message");

const bookBtn = document.getElementById("book-btn");

let selectedFlight = null;



async function loadFlight() {

    if (!flightId) {

        message.textContent = "No flight selected.";

        return;

    }

    try {

        const response = await fetch(
            "/api/flights/" + encodeURIComponent(flightId)
        );

        if (!response.ok) {

            throw new Error("Flight could not be loaded.");

        }

        const flight = await response.json();

        selectedFlight = flight;



        document.getElementById("airline").textContent =
            flight.airline;

        document.getElementById("flightNumber").textContent =
            flight.flightNumber;

        document.getElementById("origin").textContent =
            flight.origin;

        document.getElementById("destination").textContent =
            flight.destination;

        document.getElementById("departureDate").textContent =
            flight.departureDate.slice(0, 10);

        document.getElementById("departureTime").textContent =
            flight.departureTime;

        document.getElementById("arrivalTime").textContent =
            flight.arrivalTime;

        document.getElementById("price").textContent =
            flight.price;

        document.getElementById("seatsAvailable").textContent =
            flight.seatsAvailable;


        document.getElementById("flight-details").hidden = false;

        document.getElementById("booking-section").hidden = false;

        document.getElementById("passengers").max =
            flight.seatsAvailable;

        bookBtn.disabled = flight.seatsAvailable <= 0;

        message.textContent = "";

        if (flight.seatsAvailable <= 0) {

            bookingMessage.textContent = "This flight is fully booked.";

        }

    } catch (error) {

        message.textContent = error.message;

        message.style.color = "red";

    }

}



bookingForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    bookingMessage.textContent = "";

    const passengers =
        Number(document.getElementById("passengers").value);


    if (!selectedFlight) {

        bookingMessage.textContent = "Please select a flight.";

        bookingMessage.style.color = "red";

        return;

    }

    if (passengers < 1 ||
        passengers > selectedFlight.seatsAvailable) {

        bookingMessage.textContent = "Not enough available seats.";

        bookingMessage.style.color = "red";

        return;

    }

    if (!document.getElementById("passengerName").value.trim()) {

        bookingMessage.textContent = "Please enter your full name.";

        bookingMessage.style.color = "red";

        return;

    }



    const booking = {

        reference: crypto.randomUUID().slice(0, 8).toUpperCase(),

        flight: selectedFlight,

        passengerName:
            document.getElementById("passengerName").value.trim(),

        email:
            document.getElementById("email").value.trim(),

        phone:
            document.getElementById("phone").value.trim(),

        passengers: passengers,

        seatClass:
            document.getElementById("seatClass").value

    };


    bookBtn.disabled = true;

    bookingMessage.textContent = "Submitting booking...";

    bookingMessage.style.color = "";


    try {

        const response = await fetch("/api/bookings", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify(booking)

        });

        const result = await response.json();

        if (!response.ok) {

            throw new Error(
                result.error || "Booking failed."
            );

        }



        bookingMessage.textContent =
            "Booking submitted successfully! Reference: " +
            result.reference;

        bookingMessage.style.color = "#4caf7d";

        bookingForm.reset();

        bookBtn.textContent = "Booking Submitted";


        const link = document.createElement("a");

        link.href = "manage-booking.html?ref=" +
            encodeURIComponent(result.reference);

        link.textContent = "View My Booking";

        link.className = "btn btn--ghost btn--lg";

        bookingMessage.appendChild(document.createElement("br"));

        bookingMessage.appendChild(link);

    } catch (error) {

        bookingMessage.textContent = error.message;

        bookingMessage.style.color = "red";

        bookBtn.disabled = false;

    }

});



loadFlight();
