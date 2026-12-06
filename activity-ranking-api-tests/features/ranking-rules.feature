@regression @ranking-rules @mock
Feature: Ranking rules — weather suitability logic
  These scenarios use MOCKED Open-Meteo fixtures so they are deterministic.
  They assert directional ranking invariants, not exact scores, because the ticket defines no formula.

  Background:
    Given the Activity Ranking API is available
    And Open-Meteo is mocked with scenario "snowy-alpine"

  Scenario: Snowy cold day ranks Skiing highest
    When I request rankings for city "Chamonix" with mocked weather
    Then the response status should be 200
    And on the first day "Skiing" should rank higher than "Surfing"
    And on the first day "Skiing" suitability should be greater than 70
    And on the first day "Skiing" reasoning should mention "snow" ignoring case

  Scenario: Clear warm day ranks Outdoor Sightseeing highly
    Given Open-Meteo is mocked with scenario "clear-warm"
    When I request rankings for city "Hyderabad" with mocked weather
    Then the response status should be 200
    And on the first day "Outdoor Sightseeing" suitability should be greater than 70
    And on the first day "Outdoor Sightseeing" reasoning should mention "Clear" ignoring case

  Scenario: Stormy day ranks Indoor Sightseeing above Outdoor
    Given Open-Meteo is mocked with scenario "stormy"
    When I request rankings for city "London" with mocked weather
    Then the response status should be 200
    And on the first day "Indoor Sightseeing" should rank higher than "Outdoor Sightseeing"
    And on the first day "Surfing" reasoning should mention "rain" or "wind" ignoring case

  Scenario: Hot day does not rank Skiing highly
    Given Open-Meteo is mocked with scenario "hot-dry"
    When I request rankings for city "Dubai" with mocked weather
    Then the response status should be 200
    And on the first day "Skiing" suitability should be less than 30
