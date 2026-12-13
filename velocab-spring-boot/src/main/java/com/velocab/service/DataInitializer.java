package com.velocab.service;

import com.velocab.model.Driver;
import com.velocab.model.DriverStatus;
import com.velocab.model.Role;
import com.velocab.model.User;
import com.velocab.model.VehicleClass;
import com.velocab.repository.DriverRepository;
import com.velocab.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.List;

@Component
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final DriverRepository driverRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${velocab.seed.admin-password:Admin@123}")
    private String adminPassword;

    @Value("${velocab.seed.rider-password:Rider@123}")
    private String riderPassword;

    public DataInitializer(
            UserRepository userRepository,
            DriverRepository driverRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.userRepository = userRepository;
        this.driverRepository = driverRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        if (userRepository.count() == 0) {
            User admin = new User();
            admin.setFullName("VeloCab Dispatch Admin");
            admin.setEmail("admin@velocab.com");
            admin.setPhone("+1-555-0100");
            admin.setPasswordHash(passwordEncoder.encode(adminPassword));
            admin.setRole(Role.ADMIN);

            User rider = new User();
            rider.setFullName("Alex Morgan");
            rider.setEmail("rider@velocab.com");
            rider.setPhone("+1-555-0142");
            rider.setPasswordHash(passwordEncoder.encode(riderPassword));
            rider.setRole(Role.RIDER);

            userRepository.saveAll(List.of(admin, rider));
        }

        if (driverRepository.count() == 0) {
            driverRepository.saveAll(List.of(
                    buildDriver("Daniel Okafor", "+1-555-0201", VehicleClass.ECONOMY, "Hyundai Ioniq 5", "8VLC 204", "4.9", 412, 37.7839, -122.4304),
                    buildDriver("Priya Nair", "+1-555-0202", VehicleClass.ECONOMY, "Kia Niro EV", "8VLC 318", "4.8", 289, 37.7669, -122.4074),
                    buildDriver("Mateo Alvarez", "+1-555-0203", VehicleClass.COMFORT, "Volvo S60 Recharge", "9VLC 512", "4.9", 634, 37.7889, -122.4134),
                    buildDriver("Hannah Lindqvist", "+1-555-0204", VehicleClass.COMFORT, "Polestar 2 Long Range", "9VLC 640", "5.0", 520, 37.7629, -122.4284),
                    buildDriver("Kenji Takahashi", "+1-555-0205", VehicleClass.SUV, "Rivian R1S Dual", "7VLC 881", "4.9", 348, 37.7789, -122.4014),
                    buildDriver("Claire Beaumont", "+1-555-0206", VehicleClass.PREMIER, "Mercedes-Benz EQE 500", "6VLC 990", "5.0", 780, 37.7699, -122.4364)
            ));
        }
    }

    private Driver buildDriver(String name, String phone, VehicleClass vc, String model,
                               String plate, String rating, int trips, double lat, double lng) {
        Driver d = new Driver();
        d.setFullName(name);
        d.setPhone(phone);
        d.setVehicleClass(vc);
        d.setVehicleModel(model);
        d.setPlateNumber(plate);
        d.setStatus(DriverStatus.AVAILABLE);
        d.setRating(new BigDecimal(rating));
        d.setTotalTrips(trips);
        d.setCurrentLat(lat);
        d.setCurrentLng(lng);
        return d;
    }
}
